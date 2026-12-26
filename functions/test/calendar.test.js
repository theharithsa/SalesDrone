import assert from 'node:assert/strict';
import { test } from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { AppError } from '../src/contracts.js';
import { serializeCalendar } from '../src/calendar.js';
import { safeLogFields } from '../src/observability-contract.js';
import { path } from '../src/policy.js';
import { memoryStore } from '../src/store.js';

test('iCalendar folds UTF-8 on character boundaries and escapes line and list delimiters', () => {
  const summary = 'Prepare, ship; path\\leaf\r\n' + '🌿日本'.repeat(16);
  const file = serializeCalendar([{
    id: 'private-task-id', dueAt: '2026-12-17T18:00:00+05:30', revisedAt: '2026-12-17T01:00:00-04:00',
    sequence: 2, summary,
  }]);
  assert.ok(file.endsWith('END:VCALENDAR\r\n'));
  assert.ok(file.split('\r\n').every(line => Buffer.byteLength(line) <= 75));
  const unfolded = file.replace(/\r\n /g, '');
  assert.ok(unfolded.includes('DTSTAMP:20261217T050000Z\r\nDTSTART:20261217T123000Z\r\nSEQUENCE:2\r\n'));
  assert.ok(unfolded.includes('SUMMARY:Prepare\\, ship\\; path\\\\leaf\\n' + '🌿日本'.repeat(16) + '\r\n'));
  assert.match(unfolded, /UID:[a-f0-9]{64}@salesdrone\.in/);
  assert.ok(!file.includes('private-task-id'));
});

test('private snapshot checks current eligibility and keeps event identity after a reschedule', async () => {
  const now = '2026-12-17T00:00:00Z';
  const store = memoryStore({
    [path('members', 'owner')]: { uid: 'owner', role: 'SDR', scope: 'assigned', active: true, capabilities: ['leads:read'], version: 1 },
    [path('leads', 'visible')]: { assignedToUid: 'owner', name: 'Synthetic lead name' },
    [path('leads', 'hidden')]: { assignedToUid: 'other' },
    [path('leads', 'suppressed')]: { assignedToUid: 'owner', doNotContact: true },
    [path('leads', 'archive')]: { assignedToUid: 'owner', archived: true },
  });
  const tasks = [
    { id: 'eligible-shared', leadId: 'visible' },
    { id: 'eligible-own', leadId: null, dueAt: '2026-12-18T10:00:00+10:00' },
    { id: 'shared-owner-mismatch', leadId: 'visible', recipientUid: 'other' },
    { id: 'injected-private', creatorUid: 'other' },
    { id: 'unexpected-lead', leadId: 'hidden' },
    { id: 'outreach-denied', leadId: 'suppressed', kind: 'outreach' },
    { id: 'archived-task', leadId: 'archive' },
    { id: 'terminal-task', state: 'Completed' },
    { id: 'out-of-window', dueAt: '2027-01-16T00:00:00Z' },
    { id: 'deleted-task', deleted: true },
  ];
  for (const task of tasks) await store.set(path('tasks', task.id), {
    recipientUid: 'owner', creatorUid: 'owner', leadId: null, state: 'Pending', kind: 'administrative',
    title: 'Synthetic confidential task title', dueAt: '2026-12-17T12:00:00Z', createdAt: now, version: 1, ...task,
  });
  const app = createApp({
    store, now: () => now,
    verifyToken: async uid => ({ uid, email: 'owner@example.com', email_verified: true, firebase: { sign_in_provider: 'google.com' } }),
    verifyAppCheck: async token => { if (token !== 'test-attestation') throw new AppError(403, 'APP_CHECK', 'Attestation required'); },
  });
  const route = '/api/v1/calendar/snapshot';
  const download = (target = route) => request(app).get(target).set('Authorization', 'Bearer owner').set('X-Firebase-AppCheck', 'test-attestation');
  await request(app).get(route).expect(401);
  await request(app).get(route).set('Authorization', 'Bearer owner').expect(403);
  await download(route + '?limit=1').expect(400);
  const before = await download().expect(200).expect('Cache-Control', 'no-store')
    .expect('Content-Type', /text\/calendar/).expect('Content-Disposition', /attachment.*salesdrone-tasks.ics/);
  assert.equal((before.text.match(/BEGIN:VEVENT/g) || []).length, 2);
  assert.ok(!/confidential|visible|eligible|owner|Synthetic/.test(before.text));
  assert.match(before.text, /SUMMARY:SalesDrone task/);
  assert.match(before.text, /SUMMARY:SalesDrone reminder/);

  const shared = await store.get(path('tasks', 'eligible-shared'));
  await store.set(path('tasks', shared.id), { ...shared, dueAt: '2026-12-17T16:00:00Z', version: 2, updatedAt: '2026-12-17T01:00:00Z' });
  const updated = await download().expect(200);
  assert.deepEqual(updated.text.match(/^UID:.*$/gm), before.text.match(/^UID:.*$/gm));
  assert.match(updated.text, /DTSTART:20261217T160000Z\r\nSEQUENCE:2/);
  await store.set(path('leads', 'visible'), { assignedToUid: 'other' });
  const scoped = await download().expect(200);
  assert.doesNotMatch(scoped.text, /SUMMARY:SalesDrone task/);
  await store.delete(path('tasks', 'eligible-own'));
  await download().expect(204);

  for (let i = 0; i < 101; i++) await store.set(path('tasks', 'limit-' + i), {
    id: 'limit-' + i, creatorUid: 'owner', recipientUid: 'owner', state: 'Pending', dueAt: '2026-12-18T00:00:00Z',
  });
  const overflow = await download().expect(413);
  assert.equal(overflow.body.error.code, 'CALENDAR_LIMIT');
  const member = await store.get(path('members', 'owner'));
  await store.set(path('members', 'owner'), { ...member, active: false, version: 2 });
  await download().expect(403);
});

test('Calendar event counts are safe telemetry and contents are dropped', () => {
  const { fields, dropped } = safeLogFields({
    'operation.stage': 'calendar_snapshot',
    'calendar.event_count': 3,
    'calendar.summary': 'Confidential task',
  });
  assert.deepEqual(fields, { 'operation.stage': 'calendar_snapshot', 'calendar.event_count': 3 });
  assert.equal(dropped, 1);
});

test('opt-in feed checks current scope before conditional reads and never replays secrets', async () => {
  const now = '2026-12-17T00:00:00Z';
  const owner = { uid:'owner', role:'SDR', scope:'assigned', active:true, capabilities:['leads:read'], version:1 };
  const task = { id:'test', title:'confidential', recipientUid:'owner', leadId:'visible', kind:'outreach',
    state:'Pending', dueAt:'2026-12-17T12:00:00Z', createdAt:now, version:1 };
  const gate = path('operational','calendarFeed');
  const store = memoryStore({
    [path('members','owner')]:owner, [path('leads','visible')]:{ assignedToUid:'owner' },
    [path('tasks','test')]:task, [path('tasks','other')]:{...task,id:'other',recipientUid:'other'},
  });
  const setup = { store, now:()=>now,
    verifyToken:async uid=>({ uid, email:'test@example.org', email_verified:true, firebase:{sign_in_provider:'google.com'} }),
    verifyAppCheck:async t=>{ if(t!=='valid') throw new AppError(403,'APP_CHECK','Denied'); } };
  const app=createApp({...setup,calendarPreprod:true});
  const route='/api/v1/calendar/subscription';
  const session=q=>q.set('Authorization','Bearer owner').set('X-Firebase-AppCheck','valid');
  const change=(action,expectedVersion,key=crypto.randomUUID())=>session(request(app).post(route))
    .set('Idempotency-Key',key).send({action,expectedVersion});
  const feed=async url=>{
    const {hash}=await import('../src/policy.js');
    const secret=new URL(url).pathname.split('/').pop().split('.')[0];
    assert.equal(JSON.stringify(store.dump()).includes(secret),false);
    return (method='get')=>request(app)[method]('/api/v1/calendar/feed').set('x-sdr-calendar-proof',hash(secret));
  };
  await session(request(createApp(setup)).get(route)).expect(404);
  await request(app).get(route).expect(401);
  await request(app).post(route).set('Authorization','Bearer owner').expect(403);
  await change('create',0).expect(404);
  store.set(gate,{privacyVerified:true});
  await change('bogus',0).expect(400);
  const key=crypto.randomUUID();
  const first=await change('create',0,key).expect(200);
  const get=await feed(first.body.url);
  assert.equal((await change('create',0,key).expect(200)).body.url,undefined);
  assert.equal((await session(request(app).get(route)).expect(200)).body.url,undefined);
  await change('rotate',0).expect(409);
  const before=await get().expect(200).expect('Cache-Control','private, no-store');
  assert.equal(before.text.match(/BEGIN:VEVENT/g)?.length,1);
  assert.doesNotMatch(before.text,/confidential|visible|owner/);
  const tag=before.headers.etag;
  await get('head').expect(200).expect('ETag',tag);
  await get().set('If-None-Match',tag).expect(304);
  const uid=before.text.match(/UID:.+/)[0];
  store.set(path('tasks','test'),{...task,dueAt:'2026-12-18T13:30:00Z',version:2});
  const moved=await get().set('If-None-Match',tag).expect(200);
  assert.ok(moved.text.includes(uid) && moved.text.includes('SEQUENCE:2') && moved.text.includes('20261218T133000Z'));
  for(const state of ['Completed','Cancelled']) {
    store.set(path('tasks','test'),{...task,state});
    assert.doesNotMatch((await get().set('If-None-Match',tag).expect(200)).text,/VEVENT/);
    store.set(path('tasks','test'),{...task,version:4});
    assert.ok((await get().expect(200)).text.includes(uid));
  }
  for(const edit of [{assignedToUid:'other'},{archived:true},{doNotContact:true}]) {
    store.set(path('leads','visible'),{assignedToUid:'owner',...edit});
    assert.doesNotMatch((await get().set('If-None-Match',tag).expect(200)).text,/VEVENT/);
  }
  store.set(path('members','owner'),{...owner,active:false});
  await get().set('If-None-Match',tag).expect(404);
  store.set(path('members','owner'),owner);
  const rotated=await feed((await change('rotate',1).expect(200)).body.url);
  await get().set('If-None-Match',tag).expect(404);
  const fresh = await rotated().set('If-None-Match',tag).expect(200);
  assert.notEqual(fresh.headers.etag,tag);
  await rotated('head').set('If-None-Match',fresh.headers.etag).expect(304);
  store.set(path('members','owner'),{...owner,capabilities:[]});
  await rotated().set('If-None-Match',fresh.headers.etag).expect(404);
  store.set(path('members','owner'),owner);
  store.set(gate,{privacyVerified:false});
  await rotated().expect(404);
  await change('revoke',2).expect(200);
  store.set(gate,{privacyVerified:true});
  await rotated().expect(404);
  for(let i=0;i<60;i++) await request(app).get('/api/v1/calendar/feed');
  await rotated().expect(429);
});
