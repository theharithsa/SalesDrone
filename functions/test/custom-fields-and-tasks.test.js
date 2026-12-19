import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { randomUUID } from 'node:crypto';
import { createApp } from '../src/app.js';
import { memoryStore } from '../src/store.js';
import { observableStore } from '../src/observable-store.js';
import { advanceChoiceRename, CHOICE_RENAME_PATH } from '../src/field-choice-rename.js';
import { path, googleIdentity } from '../src/policy.js';
import { DEFAULT_FIELD_OPTIONS } from '../src/field-options.js';
import { dispatchReminders } from '../src/reminders.js';
const now = '2026-10-24T12:00:00.000Z';
async function setup(store = memoryStore()) {
  const
    app = createApp({
      store,
      now: () => now,
      verifyToken: async (uid) => ({
        uid,
        email:
          uid === 'admin'
            ? 'spraghav@gmail.com'
            : uid === 'other'
              ? 'theharithsa@gmail.com'
              : 'viewer@example.com',
        email_verified: true,
        firebase: { sign_in_provider: 'google.com' },
      }),
    });
  const call = (method, url, body, uid = 'admin') => {
    const r = request(app)
      [method]('/api/v1' + url)
      .set('Authorization', 'Bearer ' + uid)
      .set('Idempotency-Key', randomUUID());
    return body ? r.send(body) : r;
  };
  await call('get', '/me').expect(200);
  await call('get', '/me', null, 'other').expect(200);
  await store.run(async (tx) =>
    tx.set(path('members', 'viewer'), {
      id: 'viewer',
      uid: 'viewer',
      role: 'Viewer',
      scope: 'all',
      active: true,
      version: 1,
      capabilities: ['leads:read'],
    }),
  );
  return { store, call };
}
const lead = {
  name: 'Synthetic customer',
  phone: '+12025550188',
  enquiryDate: '2026-10-24',
};
const task = {
  title: 'Original reminder',
  dueAt: '2026-10-25T10:00:00Z',
  timezone: 'Asia/Kolkata',
  kind: 'administrative',
};
test('only admins can save workspace choices; protected values, uniqueness and versions are enforced', async () => {
  const s = await setup();
  const c = (await s.call('get', '/field-options', null, 'viewer').expect(200))
    .body;
  assert.equal(c.version, 1);
  const values = structuredClone(DEFAULT_FIELD_OPTIONS);
  values.stage.push('Negotiating');
  values.outcome.push('Assistant answered');
  values.source.push('Partner programme');
  values.zone.push('Healthcare');
  values.countryCode.push('+49');
  await s
    .call('patch', '/field-options', { expectedVersion: 1, values }, 'viewer')
    .expect(403);
  const updated = (
    await s
      .call('patch', '/field-options', { expectedVersion: 1, values })
      .expect(200)
  ).body;
  assert.equal(updated.version, 2);
  assert.ok(updated.values.stage.includes('Negotiating'));
  await s
    .call('patch', '/field-options', { expectedVersion: 1, values })
    .expect(409);
  const bad = structuredClone(values);
  bad.disposition = bad.disposition.filter((v) => v !== 'Do not contact');
  await s
    .call('patch', '/field-options', { expectedVersion: 2, values: bad })
    .expect(400);
  const duplicate = structuredClone(values);
  duplicate.source.push('PARTNER PROGRAMME');
  await s
    .call('patch', '/field-options', { expectedVersion: 2, values: duplicate })
    .expect(400);
});
test('custom stages and outcomes work in lead capture, calls and imports; unconfigured workflow values fail', async () => {
  const s = await setup(),
    values = structuredClone(DEFAULT_FIELD_OPTIONS);
  values.stage.push('Negotiating');
  values.outcome.push('Assistant answered');
  values.disposition.push('Awaiting documents');
  await s
    .call('patch', '/field-options', { expectedVersion: 1, values })
    .expect(200);
  const l = (
    await s
      .call('post', '/leads', { ...lead, stage: 'Negotiating' })
      .expect(200)
  ).body;
  await s
    .call('post', '/leads', {
      ...lead,
      phone: '+12025550189',
      stage: 'Made up',
    })
    .expect(400);
  await s
    .call('post', '/leads/' + l.id + '/activities', {
      type: 'call',
      outcome: 'Made up',
      expectedVersion: 1,
    })
    .expect(400);
  await s
    .call('post', '/leads/' + l.id + '/activities', {
      type: 'call',
      outcome: 'Assistant answered',
      disposition: 'Awaiting documents',
      expectedVersion: 1,
    })
    .expect(200);
  const i = (
    await s
      .call('post', '/imports/preview', {
        filename: 'synthetic.csv',
        sheet: 'Sheet1',
        rows: [
          { ...lead, phone: '+12025550190', legacyStatus: 'Legacy sales step' },
        ],
        statusMap: { 'Legacy sales step': 'Negotiating' },
      })
      .expect(200)
  ).body;
  assert.equal(i.valid, 1);
  await s.call('post', '/imports/' + i.id + '/commit', {}).expect(200);
  assert.ok(
    (await s.store.query(path('leads'))).some(
      (l) => l.stage === 'Negotiating' && l.importId,
    ),
  );
});
test('retiring a choice preserves existing records and unchanged edits while preventing new use', async () => {
  const s = await setup(),
    values = structuredClone(DEFAULT_FIELD_OPTIONS);
  values.stage.push('Retired stage');
  await s
    .call('patch', '/field-options', { expectedVersion: 1, values })
    .expect(200);
  const l = (
    await s
      .call('post', '/leads', { ...lead, stage: 'Retired stage' })
      .expect(200)
  ).body;
  await s
    .call('patch', '/field-options', {
      expectedVersion: 2,
      values: DEFAULT_FIELD_OPTIONS,
    })
    .expect(200);
  await s
    .call('patch', '/leads/' + l.id, {
      expectedVersion: 1,
      name: 'Corrected synthetic name',
      stage: 'Retired stage',
    })
    .expect(200);
  await s
    .call('post', '/leads', {
      ...lead,
      phone: '+12025550191',
      stage: 'Retired stage',
    })
    .expect(400);
  const filtered = (
    await s
      .call(
        'get',
        '/leads?filters=[]&stage=' + encodeURIComponent('Retired stage'),
      )
      .expect(200)
  ).body;
  assert.equal(filtered.items.length, 1);
});
test('task editing changes title, type and timing with validation, owner checks and stale-write protection', async () => {
  const s = await setup(),
    l = (await s.call('post', '/leads', lead).expect(200)).body,
    t = (await s.call('post', '/tasks', { ...task, leadId: l.id }).expect(200))
      .body;
  await s
    .call(
      'patch',
      '/tasks/' + t.id,
      { expectedVersion: 1, title: 'Other user edit' },
      'other',
    )
    .expect(403);
  const edited = (
    await s
      .call('patch', '/tasks/' + t.id, {
        expectedVersion: 1,
        comment: 'Fictional scheduling reason',
        title: 'Prepare proposal',
        kind: 'outreach',
        dueAt: '2026-10-26T05:00:00Z',
      })
      .expect(200)
  ).body;
  assert.equal(edited.version, 2);
  assert.equal(edited.title, 'Prepare proposal');
  assert.equal(edited.kind, 'outreach');
  await s
    .call('patch', '/tasks/' + t.id, { expectedVersion: 1, title: 'Stale' })
    .expect(409);
  await s
    .call('patch', '/tasks/' + t.id, { expectedVersion: 2, title: '' })
    .expect(400);
  await s
    .call('patch', '/tasks/' + t.id, {
      expectedVersion: 2,
      recipientUid: 'other',
    })
    .expect(400);
});
test('deleting a task removes it from all UI queries and prevents pending delivery without erasing its audit', async () => {
  const s = await setup(),
    t = (await s.call('post', '/tasks', task).expect(200)).body;
  await s.call('delete', '/tasks/' + t.id, { expectedVersion: 2 }).expect(409);
  await s
    .call('delete', '/tasks/' + t.id, { expectedVersion: 1 }, 'viewer')
    .expect(403);
  await s.call('delete', '/tasks/' + t.id, { expectedVersion: 1 }).expect(200);
  await s.call('get', '/tasks/' + t.id).expect(404);
  for (const state of ['Pending', 'Cancelled'])
    assert.equal(
      (await s.call('get', '/tasks?state=' + state).expect(200)).body.items
        .length,
      0,
    );
  const stored = await s.store.get(path('tasks', t.id));
  assert.equal(stored.deleted, true);
  assert.equal(stored.state, 'Cancelled');
  assert.ok(stored.deletedAt);
  assert.equal(
    (await s.store.get(path('reminderDeliveries', t.id + '_1'))).status,
    'Cancelled',
  );
  let sent = 0;
  await dispatchReminders({
    store: s.store,
    now: () => '2026-10-26T12:00:00Z',
    send: async () => sent++,
  });
  assert.equal(sent, 0);
  assert.ok(
    (await s.store.query(path('auditEvents'))).some(
      (e) =>
        e.action === 'DELETE /api/v1/tasks/:id' ||
        e.action === 'DELETE /tasks/:id',
    ),
  );
});
test('another admin cannot delete a lead-linked task owned by someone else', async () => {
  const s = await setup(),
    l = (await s.call('post', '/leads', lead).expect(200)).body,
    t = (await s.call('post', '/tasks', { ...task, leadId: l.id }).expect(200))
      .body;
  await s
    .call('delete', '/tasks/' + t.id, { expectedVersion: 1 }, 'other')
    .expect(403);
  assert.equal(
    (await s.call('get', '/tasks/' + t.id).expect(200)).body.title,
    task.title,
  );
});

test('custom lead fields enforce types, required values, dropdown choices, permissions and retirement without losing history', async () => {
  const s = await setup();
  const config = (await s.call('get', '/field-options').expect(200)).body;
  const fields = [
    {
      id: 'cf_product',
      label: 'Product interest',
      type: 'select',
      options: ['Drone', 'Camera'],
      required: true,
      deleted: false,
    },
    {
      id: 'cf_budget',
      label: 'Budget',
      type: 'number',
      options: [],
      required: false,
      deleted: false,
    },
    {
      id: 'cf_date',
      label: 'Meeting date',
      type: 'date',
      options: [],
      required: false,
      deleted: false,
    },
    {
      id: 'cf_approved',
      label: 'Approved',
      type: 'checkbox',
      options: [],
      required: false,
      deleted: false,
    },
  ];
  await s
    .call(
      'patch',
      '/field-options',
      {
        expectedVersion: config.version,
        values: config.values,
        customFields: fields,
        hiddenFields: ['company'],
      },
      'viewer',
    )
    .expect(403);
  const saved = (
    await s
      .call('patch', '/field-options', {
        expectedVersion: config.version,
        values: config.values,
        customFields: fields,
        hiddenFields: ['company'],
      })
      .expect(200)
  ).body;
  assert.deepEqual(saved.hiddenFields, ['company']);
  await s.call('post', '/leads', lead).expect(400);
  for (const invalid of [
    { cf_product: 'Other' },
    { cf_product: 'Drone', cf_budget: '100' },
    { cf_product: 'Drone', cf_date: '2026-02-30' },
    { cf_product: 'Drone', cf_approved: 'yes' },
    { cf_product: 'Drone', cf_unknown: 'x' },
  ])
    await s
      .call('post', '/leads', { ...lead, customFields: invalid })
      .expect(400);
  const l = (
    await s
      .call('post', '/leads', {
        ...lead,
        customFields: {
          cf_product: 'Drone',
          cf_budget: 0,
          cf_approved: false,
          cf_date: '2026-11-02',
        },
      })
      .expect(200)
  ).body;
  assert.equal(l.customFields.cf_budget, 0);
  const retired = (
    await s
      .call('patch', '/field-options', {
        expectedVersion: saved.version,
        values: saved.values,
        customFields: fields.map((f) =>
          f.id === 'cf_product' ? { ...f, deleted: true } : f,
        ),
      })
      .expect(200)
  ).body;
  await s
    .call('patch', '/field-options', {
      expectedVersion: retired.version,
      values: retired.values,
      customFields: fields,
    })
    .expect(400);
  await s
    .call('patch', '/leads/' + l.id, {
      expectedVersion: l.version,
      customFields: { cf_product: 'Camera' },
    })
    .expect(400);
  const updated = (
    await s
      .call('patch', '/leads/' + l.id, {
        expectedVersion: l.version,
        customFields: { cf_budget: 250 },
      })
      .expect(200)
  ).body;
  assert.equal(updated.customFields.cf_product, 'Drone');
  assert.equal(updated.customFields.cf_approved, false);
  assert.equal(updated.customFields.cf_budget, 250);
  // Saving shared dropdowns with the original request shape must preserve custom definitions.
  const after = (
    await s
      .call('patch', '/field-options', {
        expectedVersion: retired.version,
        values: retired.values,
      })
      .expect(200)
  ).body;
  assert.equal(after.customFields.length, 4);
  assert.deepEqual(after.hiddenFields, ['company']);
});
test('invalid custom definitions and hiding essential fields are rejected', async () => {
  const s = await setup();
  const c = (await s.call('get', '/field-options').expect(200)).body;
  const f = {
    id: 'cf_one',
    label: 'One',
    type: 'select',
    options: [],
    required: false,
    deleted: false,
  };
  for (const change of [
    { customFields: [f] },
    {
      customFields: [
        { ...f, type: 'text' },
        { ...f, type: 'text' },
      ],
    },
    { hiddenFields: ['enquiryDate'] },
    { hiddenFields: ['phone', 'email'] },
    { hiddenFields: ['unrecognized'] },
    { customFields: [{ ...f, id: '__proto__', type: 'text' }] },
  ])
    await s
      .call('patch', '/field-options', {
        expectedVersion: 1,
        values: c.values,
        ...change,
      })
      .expect(400);
});

test('custom filters use validated definitions and remain scoped to permitted leads', async () => {
  const s = await setup();
  const c = (await s.call('get', '/field-options').expect(200)).body;
  const fields = [
    {
      id: 'cf_product',
      label: 'Product',
      type: 'text',
      options: [],
      required: false,
      deleted: false,
    },
    {
      id: 'cf_date',
      label: 'Visit',
      type: 'date',
      options: [],
      required: false,
      deleted: false,
    },
  ];
  await s
    .call('patch', '/field-options', {
      expectedVersion: 1,
      values: c.values,
      customFields: fields,
    })
    .expect(200);
  await s
    .call('post', '/leads', {
      ...lead,
      customFields: { cf_product: 'Drone', cf_date: '2026-11-02' },
    })
    .expect(200);
  const query = (filters) =>
    '/leads?filters=' + encodeURIComponent(JSON.stringify(filters));
  const result = (
    await s
      .call(
        'get',
        query([
          { field: 'cf_product', op: 'equals', value: 'drone' },
          { field: 'cf_date', op: 'after', value: '2026-11-01' },
        ]),
      )
      .expect(200)
  ).body;
  assert.equal(result.items.length, 1);
  await s
    .call('get', query([{ field: 'cf_missing', op: 'equals', value: 'x' }]))
    .expect(400);
  await s
    .call(
      'get',
      query([{ field: 'cf_product', op: 'before', value: '2026-11-01' }]),
    )
    .expect(400);
  await s.store.run(async (tx) =>
    tx.set(path('members', 'viewer'), {
      ...(await tx.get(path('members', 'viewer'))),
      scope: 'assigned',
    }),
  );
  const scoped = (
    await s
      .call(
        'get',
        query([{ field: 'cf_product', op: 'equals', value: 'drone' }]),
        null,
        'viewer',
      )
      .expect(200)
  ).body;
  assert.equal(scoped.items.length, 0);
});

test('Google profile photos come only from verified identity claims and fall back safely', () => {
  const token = {
    uid: 'photo-user',
    email: 'photo@example.com',
    email_verified: true,
    firebase: { sign_in_provider: 'google.com' },
    picture: 'https://lh3.googleusercontent.com/a/example',
  };
  assert.equal(googleIdentity(token).photoURL, token.picture);
  assert.equal(
    googleIdentity({ ...token, picture: 'javascript:alert(1)' }).photoURL,
    undefined,
  );
  assert.equal(
    googleIdentity({ ...token, picture: 'https://example.com/photo.png' })
      .photoURL,
    undefined,
  );
  assert.throws(() => googleIdentity({ ...token, email_verified: false }));
});


test('Admin may retire either contact field and other standard fields without erasing contacts or weakening save validation', async () => {
  const s = await setup();
  const c = (await s.call('get', '/field-options').expect(200)).body;
  const existing = (await s.call('post', '/leads', lead).expect(200)).body;
  const hiddenFields = ['phone', 'countryCode', 'stage', 'comments', 'outcome', 'disposition', 'assignedToUid', 'lastCallOutcome', 'lastContactAt', 'doNotContact', 'needsReview', 'latestComment'];
  const saved = (await s.call('patch', '/field-options', {
    expectedVersion: c.version, values: c.values, hiddenFields,
  }).expect(200)).body;
  assert.deepEqual(saved.hiddenFields, hiddenFields);
  assert.equal((await s.call('get', '/leads/' + existing.id).expect(200)).body.phone, lead.phone);
  await s.call('post', '/leads', {...lead, phone: '', email: 'synthetic@example.com'}).expect(400);
  await s.call('post', '/leads', {...lead, phone: '', email: ''}).expect(400);
  await s.call('patch', '/field-options', {
    expectedVersion: saved.version, values: c.values, hiddenFields: ['email'],
  }).expect(200);
  await s.call('patch', '/field-options', {
    expectedVersion: saved.version, values: c.values, hiddenFields: [],
  }).expect(409);
  const restored = (await s.call('patch', '/field-options', {
    expectedVersion: saved.version + 1, values: c.values, hiddenFields: [],
  }).expect(200)).body;
  assert.deepEqual(restored.hiddenFields, []);
});

test('task pages project current minimal lead names without relying on lead-list pagination or exposing another recipient',async()=>{
 const s=await setup();
 const l=(await s.call('post','/leads',{...lead,name:'Fictional linked customer',company:'Fictional Supplies'}).expect(200)).body;
 const own=(await s.call('post','/tasks',{...task,leadId:l.id}).expect(200)).body;
 await s.call('post','/tasks',{...task,title:'Other private task',leadId:l.id},'other').expect(200);
 const personal=(await s.call('post','/tasks',task).expect(200)).body;
 let items=(await s.call('get','/tasks?state=Pending').expect(200)).body.items;
 assert.equal(items.length,2);
 assert.deepEqual(items.find(t=>t.id===own.id).lead,{id:l.id,name:l.name,company:l.company,avatarId:null});
 assert.equal(items.find(t=>t.id===personal.id).lead,null);
 assert.equal(items.some(t=>t.title==='Other private task'),false);
 await s.store.run(async tx=>{const current=await tx.get(path('leads',l.id));tx.set(path('leads',l.id),{...current,name:'Renamed fictional customer'});});
 items=(await s.call('get','/tasks').expect(200)).body.items;
 assert.equal(items.find(t=>t.id===own.id).lead.name,'Renamed fictional customer');
 await s.store.run(async tx=>{
  const member=await tx.get(path('members','viewer'));tx.set(path('members','viewer'),{...member,scope:'assigned'});
  const linked=await tx.get(path('tasks',own.id)),privateTask=await tx.get(path('tasks',personal.id));
  tx.set(path('tasks','scoped-linked'),{...linked,id:'scoped-linked',recipientUid:'viewer',creatorUid:'viewer'});
  tx.set(path('tasks','scoped-personal'),{...privateTask,id:'scoped-personal',recipientUid:'viewer',creatorUid:'viewer'});
 });
 items=(await s.call('get','/tasks',null,'viewer').expect(200)).body.items;
 assert.deepEqual(items.map(t=>t.id),['scoped-personal']);
});

test('shared lead task readers see responsibility while any current lead editor can complete without becoming recipient',async()=>{
 const s=await setup();
 await s.store.set(path('settings','workspace'),{version:2,assignedOnly:false,exportsEnabled:true});
 const l=(await s.call('post','/leads',lead).expect(200)).body;
 const t=(await s.call('post','/tasks',{...task,leadId:l.id},'other').expect(200)).body;
 await s.call('post','/tasks',task,'other').expect(200);
 await s.store.run(async tx=>{const m=await tx.get(path('members','other'));tx.set(path('members','other'),{...m,name:'Fictional task owner'});});
 const list=(await s.call('get','/leads/'+l.id+'/tasks',null,'viewer').expect(200)).body.items;
 assert.equal(list.length,1);assert.equal(list[0].responsible.name,'Fictional task owner');assert.equal(list[0].canManage,false);
 await s.call('patch','/leads/'+l.id+'/tasks/'+t.id,{expectedVersion:1,state:'Completed',comment:'Finished the fictional follow-up'},'viewer').expect(403);
 await s.store.run(async tx=>{const m=await tx.get(path('members','viewer'));tx.set(path('members','viewer'),{...m,capabilities:['leads:read','leads:edit'],version:2});});
 const updated=(await s.call('patch','/leads/'+l.id+'/tasks/'+t.id,{expectedVersion:1,state:'Completed',comment:'Finished the fictional follow-up'},'viewer').expect(200)).body;
 assert.equal(updated.state,'Completed');assert.equal(updated.recipientUid,'other');
 await s.call('patch','/leads/'+l.id+'/tasks/'+t.id,{expectedVersion:2,dueAt:'2026-10-26T10:00:00Z'},'viewer').expect(409);
 await s.call('patch','/tasks/'+t.id,{expectedVersion:2,title:'Not the owner'},'admin').expect(403);
 const url='/leads/'+l.id+'/tasks/'+t.id;
 await s.call('patch',url,{expectedVersion:2,state:'Pending',dueAt:'2026-10-26T10:00:00Z'},'viewer').expect(400);
 const reopened=(await s.call('patch',url,{expectedVersion:2,state:'Pending',dueAt:'2026-10-26T10:00:00Z',comment:'Additional fictional follow-up'},'viewer').expect(200)).body;
 assert.equal(reopened.state,'Pending');
 assert.equal(reopened.completedAt,null);
 assert.equal(reopened.recipientUid,'other');
 assert.deepEqual(reopened.changeHistory.map((item)=>item.action),['Completed','Reopened']);
 assert.equal((await s.store.get(path('reminderDeliveries',t.id+'_1'))).status,'Cancelled');
 assert.equal((await s.store.get(path('reminderDeliveries',t.id+'_3'))).status,'Pending');
 await s.store.run(async tx=>{const m=await tx.get(path('members','viewer'));tx.set(path('members','viewer'),{...m,scope:'assigned',version:3});});
 await s.call('get','/leads/'+l.id+'/tasks',null,'viewer').expect(404);
});

test('shared task production indexes include the store adapter id ordering for unfiltered and state-filtered pages',async()=>{
 const {readFile}=await import('node:fs/promises');const config=JSON.parse(await readFile(new URL('../../firestore.indexes.json',import.meta.url),'utf8'));
 for(const fields of [['leadId','dueAt','id'],['leadId','state','dueAt','id'],['dueAt','id'],['state','dueAt','id']])assert.ok(config.indexes.some(i=>i.collectionGroup==='tasks'&&i.queryScope==='COLLECTION'&&JSON.stringify(i.fields)===JSON.stringify(fields.map(fieldPath=>({fieldPath,order:'ASCENDING'})))),'Missing production index '+fields.join(','));
});

test('main accessible task view uses scoped sparse pages, preserves private defaults and exposes editor capabilities',async()=>{
 const s=await setup();await s.store.set(path('settings','workspace'),{version:2,assignedOnly:false,exportsEnabled:true});
 await s.store.run(async tx=>{
  const m=await tx.get(path('members','viewer'));tx.set(path('members','viewer'),{...m,scope:'assigned'});
  tx.set(path('members','other'),{...(await tx.get(path('members','other'))),name:'Fictional responsible member'});
  tx.set(path('leads','in'),{id:'in',name:'Accessible fictional lead',assignedToUid:'viewer',version:1});
  tx.set(path('leads','out'),{id:'out',name:'Never expose this lead',assignedToUid:'other',version:1});
  for(const [id,leadId,recipientUid,hour]of [['a','out','other','09'],['b',null,'other','10'],['c','in','other','11'],['d',null,'viewer','12']])tx.set(path('tasks',id),{...task,id,leadId,recipientUid,creatorUid:recipientUid,state:'Pending',version:1,dueAt:'2026-10-25T'+hour+':00:00Z'});
 });
 let cursor=null,rows=[],first;
 do{const p=(await s.call('get','/tasks?view=accessible&state=Pending&limit=1'+(cursor?'&cursor='+encodeURIComponent(cursor):''),null,'viewer').expect(200)).body;if(!first)first=p;rows.push(...p.items);cursor=p.nextCursor;}while(cursor);
 assert.equal(first.items.length,0);assert.ok(first.nextCursor?.startsWith('v2.'));assert.ok(!Buffer.from(first.nextCursor.split('.')[2],'base64url').includes(Buffer.from('2026-10-25')));assert.deepEqual(rows.map(t=>t.id),['c','d']);
 assert.equal(rows[0].lead.name,'Accessible fictional lead');assert.equal(rows[0].responsible.name,'Fictional responsible member');assert.equal(rows[0].canManage,false);assert.equal(rows[0].canEditOwn,false);assert.equal(rows[0].sharedLeadContext,'in');
 assert.deepEqual((await s.call('get','/tasks',null,'viewer').expect(200)).body.items.map(t=>t.id),['d']);
 await s.call('get','/tasks?cursor='+encodeURIComponent(first.nextCursor),null,'viewer').expect(400);
 await s.store.run(async tx=>{const m=await tx.get(path('members','viewer'));tx.set(path('members','viewer'),{...m,version:2,capabilities:['leads:read','leads:edit']});});
 const edit=(await s.call('get','/tasks?view=accessible',null,'viewer').expect(200)).body.items.find(t=>t.id==='c');assert.equal(edit.canManage,true);assert.equal(edit.canEditOwn,false);
 await s.call('patch','/leads/in/tasks/c',{expectedVersion:1,dueAt:'2026-10-26T10:00:00Z',comment:'Moved fictional follow-up'},'viewer').expect(200);
 await s.call('patch','/tasks/c',{expectedVersion:2,title:'Cannot retitle'},'viewer').expect(403);
 await s.store.run(async tx=>{const l=await tx.get(path('leads','in'));tx.set(path('leads','in'),{...l,assignedToUid:'other'});});
 assert.equal((await s.call('get','/tasks?view=accessible',null,'viewer').expect(200)).body.items.some(t=>t.id==='c'),false);
 await s.call('get','/tasks?view=unknown',null,'viewer').expect(400);
});

test('manual enquiry accepts a missing name and requires phone; field layout is versioned', async () => {
  const s = await setup();
  const created = (await s.call('post', '/leads', {...lead, name: '', source: ''}).expect(200)).body;
  assert.equal(created.name, '');
  assert.equal(created.source, '');
  const rejected = await s.call('post', '/leads', {...lead, phone: '', email: 'fictional@example.com'}).expect(400);
  assert.equal(rejected.body.error.code, 'PHONE_REQUIRED');
  const config = (await s.call('get', '/field-options').expect(200)).body;
  const change = { expectedVersion: config.version, values: config.values, fieldOrder: ['phone', 'name', 'company'], headerFields: ['location'] };
  await s.call('patch', '/field-options', {...change, headerFields: ['not_a_field']}).expect(400);
  const updated = (await s.call('patch', '/field-options', change).expect(200)).body;
  assert.deepEqual(updated.fieldOrder, change.fieldOrder);
  assert.deepEqual(updated.headerFields, change.headerFields);
  await s.call('patch', '/field-options', change).expect(409);
});

test('a workspace dropdown can upgrade to multiple choices without altering existing leads', async () => {
  const s = await setup();
  const id = 'cf_products';
  const field = { id, label: 'Products', type: 'select', options: ['Panel', 'Trim, exterior'], required: true };
  const saveField = (expectedVersion, type, who = 'admin') => s.call('patch', '/field-options',
    { expectedVersion, values: DEFAULT_FIELD_OPTIONS, customFields: [{ ...field, type }] }, who);
  await saveField(1, 'select').expect(200);
  const original = (await s.call('post', '/leads', { ...lead, customFields: { [id]: 'Panel' } }).expect(200)).body;
  await saveField(2, 'multiSelect', 'viewer').expect(403);
  await saveField(2, 'multiSelect').expect(200);
  const url = '/leads/' + original.id;
  const retained = (await s.call('get', url).expect(200)).body;
  assert.equal(retained.customFields[id], 'Panel');
  assert.equal(retained.version, original.version);

  for (const invalid of [[], ['Panel', 'Panel'], ['Unknown'], [42]]) {
    await s.call('patch', url, { expectedVersion: original.version, customFields: { [id]: invalid } }).expect(400);
  }
  const selections = ['Panel', 'Trim, exterior'];
  const updated = (await s.call('patch', url, { expectedVersion: original.version, customFields: { [id]: selections } }).expect(200)).body;
  assert.deepEqual(updated.customFields[id], selections);

  const query = encodeURIComponent(JSON.stringify([{ field: id, op: 'equals', value: 'trim, exterior' }]));
  const results = (await s.call('get', '/leads?filters=' + query).expect(200)).body;
  assert.deepEqual(results.items.map((item) => item.id), [original.id]);
  assert.deepEqual((await s.call('get', url).expect(200)).body.customFields[id], selections);
});

test('changing a custom field type preserves existing values and validates new phone edits', async () => {
  const s = await setup();
  const id = 'cf_alternate';
  const field = { id, label: 'Alternate contact', type: 'text' };
  const config = (await s.call('get', '/field-options').expect(200)).body;
  const patch = (expectedVersion, type) => ({
    expectedVersion, values: config.values, customFields: [{ ...field, type }],
    headerFields: [id, 'location'],
  });
  const originalConfig = (await s.call('patch', '/field-options', patch(config.version, 'text')).expect(200)).body;
  const original = (await s.call('post', '/leads', { ...lead, customFields: { [id]: 'Ask reception' } }).expect(200)).body;
  await s.call('patch', '/field-options', patch(originalConfig.version, 'phone'), 'viewer').expect(403);
  const converted = (await s.call('patch', '/field-options', patch(originalConfig.version, 'phone')).expect(200)).body;
  assert.deepEqual(converted.headerFields, [id, 'location']);
  const url = '/leads/' + original.id;
  const retained = (await s.call('patch', url, {
    expectedVersion: original.version, customFields: { [id]: 'Ask reception' },
  }).expect(200)).body;
  assert.equal(retained.customFields[id], 'Ask reception');
  await s.call('patch', url, { expectedVersion: retained.version, customFields: { [id]: 'not a number' } }).expect(400);
  const updated = (await s.call('patch', url, {
    expectedVersion: retained.version, customFields: { [id]: '+91 98765 43210' },
  }).expect(200)).body;
  assert.equal(updated.customFields[id], '+91 98765 43210');
});

test('product renames update all scalar and array selections and publish one safe completion event', async () => {
  const store = observableStore(memoryStore());
  const { call } = await setup(store);
  const field = {
    id: 'cf_product', label: 'Product', type: 'select',
    options: ['Fictional old model', 'Keep me'], required: false, deleted: false,
  };
  // An older workspace stores a Product dropdown and legacy strings.
  await store.run(async tx => {
    tx.set(path('settings', 'fields'), { version: 2, customFields: [field] });
    for (let n = 0; n < 46; n++) {
      const id = 'product-' + String(n).padStart(2, '0');
      tx.set(path('leads', id), { id, version: 1, archived: n === 0 || n === 45, stage: 'New',
        assignedToUid: 'viewer', customFields: { cf_product: n < 42
          ? field.options[0] : [field.options[0], 'Keep me', 'New model'] } });
    }
    tx.set(path('leads','other'), { id:'other', version:1, customFields: { cf_product: ['Keep me'] } });
  });
  const config = (await call('get', '/field-options', null, 'viewer').expect(200)).body;
  assert.equal(config.customFields[0].type, 'multiSelect');
  const rename = { expectedVersion: config.version, values: config.values,
    renameChoice: { fieldId: field.id, from: field.options[0], to: 'New model' } };
  await call('patch', '/field-options', rename, 'viewer').expect(403);
  await call('patch', '/field-options', {
    ...rename, renameChoice: { ...rename.renameChoice, to: 'KEEP ME' },
  }).expect(400);
  const saved = (await call('patch', '/field-options', rename).expect(200)).body;
  assert.deepEqual(saved.choiceRename, { status: 'Completed', updatedLeads: 0 });
  assert.deepEqual(saved.customFields[0].options, ['New model', 'Keep me']);
  assert.equal((await call('get', '/field-options', null, 'viewer').expect(200)).body.choiceRename, undefined);
  assert.equal((await store.get(path('leads','product-00'))).version, 1);
  assert.equal(store.dump()[path('leads','product-00')].customFields.cf_product,field.options[0]);
  assert.equal((await store.get(path('leads','product-00'))).customFields.cf_product,'New model');
  await call('post', '/leads', { ...lead, customFields: { cf_product: ['New model', 'Keep me'] } }).expect(200);
  await call('post', '/leads', { ...lead, phone: '+12025550189', customFields: { cf_product: [field.options[0]] } }).expect(400);
  await Promise.all([advanceChoiceRename(store, now), advanceChoiceRename(store, now)]);
  assert.equal(await advanceChoiceRename(store, now), null);
  const { updatedLeads, status, from } = await store.get(CHOICE_RENAME_PATH);
  assert.deepEqual({ updatedLeads, status, from }, { updatedLeads:0, status:'Completed', from:undefined });
  const archived = await store.get(path('leads','product-45'));
  assert.equal(archived.archived, true);
  assert.equal(archived.version, 1);
  assert.deepEqual(archived.customFields.cf_product, ['New model', 'Keep me']);
  assert.equal((await store.get(path('leads','other'))).version, 1);
  const events = (await store.query(path('telemetryOutbox'), { limit: 500 }))
    .flatMap(row => [row.event, ...(row.additionalEvents ?? [])])
    .filter(event => event?.type === 'com.avinyatech.salesdrone.settings.choice_renamed');
  assert.equal(events.length, 1);
  assert.equal(events[0].data['leads.updated'], 0);
  assert.doesNotMatch(JSON.stringify(events[0]), /Fictional old model|New model|Keep me|product-45|cf_product/);
});

test('calendar date ranges keep DST boundaries, stable sparse pages and current task access', async () => {
  const s = await setup();
  await s.store.run(async tx => {
    const member = await tx.get(path('members', 'viewer'));
    tx.set(path('members', 'viewer'), { ...member, scope: 'assigned' });
    tx.set(path('leads', 'calendar-visible'), { id: 'calendar-visible', name: 'Synthetic lead', assignedToUid: 'viewer' });
    tx.set(path('leads', 'calendar-denied'), { id: 'calendar-denied', name: 'Synthetic out of scope', assignedToUid: 'other' });
    const records = [
      ['before', null, 'viewer', '2026-03-08T04:59:59.999Z'],
      ['a-start', 'calendar-visible', 'other', '2026-03-08T05:00:00Z'],
      ['b-same-time', null, 'viewer', '2026-03-08T05:00:00Z'],
      ['c-private', null, 'other', '2026-03-08T10:00:00Z'],
      ['d-no-scope', 'calendar-denied', 'other', '2026-03-08T11:00:00Z'],
      ['e-last', null, 'viewer', '2026-03-09T03:59:59.999Z'],
      ['f-legacy-offset', null, 'viewer', '2026-03-09T17:59:59.999+14:00'],
      ['g-until', null, 'viewer', '2026-03-09T04:00:00Z'],
      ['h-legacy-until', null, 'viewer', '2026-03-08T18:00:00-10:00'],
      ['i-deleted', null, 'viewer', '2026-03-08T19:00:00Z'],
    ];
    for (const [id, leadId, recipientUid, dueAt] of records) {
      tx.set(path('tasks', id), { ...task, id, leadId, recipientUid, creatorUid: recipientUid,
        dueAt, state: 'Pending', deleted: id === 'i-deleted' });
    }
  });
  const url = '/tasks?view=accessible&state=Pending&limit=2&dueFrom=2026-03-08&dueUntil=2026-03-09&dueTimezone=America%2FNew_York';
  const read = (target, uid = 'viewer') => s.call('get', target, null, uid);
  const first = (await read(url).expect(200)).body;
  assert.deepEqual(first.items.map(row => row.id), ['a-start']);
  assert.equal(first.items[0].canManage, false);
  const cursor = '&cursor=' + encodeURIComponent(first.nextCursor);
  for (const target of [
    url.replace('03-09', '03-10'), url.replace('America%2FNew_York', 'UTC'),
    url.replace('Pending', 'Completed'), '/tasks?view=accessible',
  ]) await read(target + cursor).expect(400);
  await read(url + cursor, 'admin').expect(400);

  let page = first;
  const seen = [];
  while (true) {
    seen.push(...page.items.map(row => row.id));
    if (!page.nextCursor) break;
    assert.ok(seen.length <= 4);
    page = (await read(url + '&cursor=' + encodeURIComponent(page.nextCursor)).expect(200)).body;
  }
  assert.deepEqual(seen, ['a-start', 'b-same-time', 'e-last', 'f-legacy-offset']);
  const admin = (await read(url.replace('limit=2', 'limit=100'), 'admin').expect(200)).body;
  assert.ok(admin.items.some(row => row.id === 'd-no-scope' && row.canManage));
  assert.ok(admin.items.every(row => row.id !== 'b-same-time' && row.id !== 'c-private'));

  await s.store.run(async tx => {
    const lead = await tx.get(path('leads', 'calendar-visible'));
    tx.set(path('leads', lead.id), { ...lead, assignedToUid: 'other' });
  });
  const after = (await read(url.replace('limit=2', 'limit=100')).expect(200)).body;
  assert.ok(after.items.every(row => row.id !== 'a-start'));

  for (const target of [
    url.replace('view=accessible&', ''),
    url.replace('&dueUntil=2026-03-09', ''),
    url.replace('2026-03-08', '2026-02-29'),
    url.replace('2026-03-09', '2026-04-20'),
    url.replace('America%2FNew_York', 'Wrong%2FZone'),
    url.replace('America%2FNew_York', '%2B01%3A00'),
    url + '&from=2026-03-08&until=2026-03-15&tz=UTC',
  ]) await read(target).expect(400);
  await read(url.replace('2026-03-09', '2026-04-19')).expect(200);
});

test('built-in choices resolve across stage filters, transitions, and analytics without touching lead documents',async()=>{
  const store=memoryStore();
  const {call}=await setup(store);
  let config=(await call('get','/field-options').expect(200)).body;
  const save=async stages=>{
    config=(await call('patch','/field-options',{expectedVersion:config.version,values:{...config.values,stage:stages}}).expect(200)).body;
  };
  await save([...config.values.stage,'Trial']);
  const created=(await call('post','/leads',{...lead,stage:'Trial'}).expect(200)).body;
  const stored=store.dump()[path('leads',created.id)];
  assert.match(stored.stage,/^opt_/);
  await store.run(async tx=>tx.set(path('settings','leadResearch'),{convertedStages:['Trial']}));
  await save(config.values.stage.map(v=>v==='Trial'?'Pilot':v));
  assert.deepEqual(store.dump()[path('leads',created.id)],stored);
  assert.equal((await call('get','/leads/'+created.id).expect(200)).body.stage,'Pilot');
  assert.equal((await store.query(path('leads'),{filters:[['stage','==','Pilot']]}))[0].id,created.id);
  assert.equal(await store.count(path('leads'),[['stage','==','Pilot']]),1);
  assert.equal((await store.query(path('leadTransitions'),{filters:[['leadId','==',created.id]]}))[0].to,'Pilot');
  assert.deepEqual((await store.get(path('settings','leadResearch'))).convertedStages,['Pilot']);
});
