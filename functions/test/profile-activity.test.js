import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { datePlus } from '../src/email-policy.js';
import { path } from '../src/policy.js';
import { addActivityDay, profileActivity } from '../src/profile-activity.js';
import { memoryStore } from '../src/store.js';

test('retention keeps an unbroken streak and preserves best after old days are compacted', async () => {
  let state;
  for (let i = 0; i < 160; i++) state = addActivityDay(state, datePlus('2026-01-01', i));
  const last = datePlus('2026-01-01', 159);
  assert.equal(Object.keys(state.counts).length, 98);
  assert.equal(state.best, 160);
  state = addActivityDay(state, datePlus(last, -1));
  const store = memoryStore({
    'users/member': { timezone: 'UTC' },
    'users/member/profileActivity/summary': state,
  });
  const next = await profileActivity(store, 'member', datePlus(last, 1) + 'T12:00:00Z');
  assert.equal(next.currentStreak, 160);
  assert.equal(next.days.find(day => day.date === datePlus(last, -1)).count, 2);
  assert.ok(next.days.length <= 91);
  const gap = await profileActivity(store, 'member', datePlus(last, 2) + 'T12:00:00Z');
  assert.equal(gap.currentStreak, 0);
  assert.equal(gap.bestStreak, 160);
  state = addActivityDay(state, datePlus(last, 2));
  await store.set('users/member/profileActivity/summary', state);
  const restart = await profileActivity(store, 'member', datePlus(last, 2) + 'T12:00:00Z');
  assert.equal(restart.currentStreak, 1);
  assert.equal(restart.bestStreak, 160);
});

test('committed calls and shared completions count the actor once and preserve dates across timezone changes', async () => {
  let at = '2026-11-01T03:30:00Z';
  const people = ['actor', 'owner'];
  const lead = { id:'sample-lead', version:1, name:'Synthetic contact', stage:'New', assignedToUid:'owner' };
  const shared = { id:'shared-work', version:1, title:'Synthetic lead work', state:'Pending', recipientUid:'owner',
    creatorUid:'owner', leadId:lead.id, dueAt:'2026-11-03T10:00:00Z', timezone:'UTC' };
  const store = memoryStore({
    [path('settings', 'workspace')]: { assignedOnly:false },
    [path('leads', lead.id)]: lead,
    [path('tasks', shared.id)]: shared,
    [path('tasks', 'private-reminder')]: { ...shared, id:'private-reminder', leadId:null, recipientUid:'actor', creatorUid:'actor' },
    'users/actor': { timezone:'America/New_York' },
    ...Object.fromEntries(people.map(uid => [path('members', uid), {id:uid, uid, active:true, scope:'all', version:1, role:'SDR',
      capabilities:['leads:read','leads:edit','tasks:write','activities:write']}])),
  });
  const app = createApp({
    store, now: () => at,
    verifyToken: async uid => ({uid, email:uid + '@example.com', email_verified:true, firebase:{sign_in_provider:'google.com'}}),
  });
  const call = (method, route, body, member = 'actor', key = randomUUID()) => {
    const req = request(app)[method]('/api/v1' + route)
      .set('Authorization', 'Bearer ' + member).set('Idempotency-Key', key);
    return body ? req.send(body) : req;
  };
  const before = (await call('get', '/me/activity').expect(200)).body;
  assert.equal(before.currentStreak, 0);
  assert.ok(before.days.every(day => day.count === 0));
  await request(app).get('/api/v1/me/activity').expect(401);
  await call('get', '/me/activity?uid=owner').expect(400);

  const logged = { type:'call', outcome:'Connected', notes:'Synthetic private discussion', expectedVersion:1 };
  const callKey = randomUUID();
  await call('post', '/leads/' + lead.id + '/activities', logged, 'actor', callKey).expect(200);
  await call('post', '/leads/' + lead.id + '/activities', logged, 'actor', callKey).expect(200);
  await call('post', '/leads/' + lead.id + '/activities', { type:'note', notes:'Synthetic note', expectedVersion:2 }).expect(200);

  await call('patch', '/me', { timezone:'Asia/Kolkata', appearance:'system' }).expect(200);
  at = '2026-11-01T12:00:00Z';
  const complete = { expectedVersion:1, state:'Completed', comment:'Synthetic finished task' };
  const taskKey = randomUUID();
  await call('patch', '/leads/' + lead.id + '/tasks/' + shared.id, complete, 'actor', taskKey).expect(200);
  await call('patch', '/leads/' + lead.id + '/tasks/' + shared.id, complete, 'actor', taskKey).expect(200);
  await call('patch', '/tasks/private-reminder', complete).expect(200);
  const actor = (await call('get', '/me/activity').expect(200)).body;
  assert.equal(actor.currentStreak, 2);
  assert.equal(actor.bestStreak, 2);
  assert.equal(actor.timezone, 'Asia/Kolkata');
  assert.deepEqual(actor.days.filter(day => day.count), [
    {date:'2026-10-31', count:1}, {date:'2026-11-01', count:1},
  ]);
  assert.deepEqual(Object.keys(actor).sort(), ['bestStreak','currentStreak','days','timezone']);
  assert.doesNotMatch(JSON.stringify(actor), /Synthetic|sample-lead|shared-work|owner|actor/);
  const owner = (await call('get', '/me/activity', null, 'owner').expect(200)).body;
  assert.ok(owner.days.every(day => day.count === 0));
  assert.equal(await store.get('users/owner/profileActivity/summary'), null);
});
