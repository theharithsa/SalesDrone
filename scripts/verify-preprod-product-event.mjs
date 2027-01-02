// Exercise the application and exporter in memory. Only the isolated rename
// CloudEvent may leave the runner. No Firebase client or real account is used.
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { createApp } from '../functions/src/app.js';
import { memoryStore } from '../functions/src/store.js';
import { observableStore } from '../functions/src/observable-store.js';
import { FIELD_SETTINGS_PATH } from '../functions/src/field-options.js';
import { path } from '../functions/src/policy.js';
import { deliverTelemetry } from '../functions/src/telemetry-outbox.js';

const type = 'com.avinyatech.salesdrone.settings.choice_renamed';
const environment = 'pre-production';

export async function verifyProductEvent({ env, fetchImpl }) {
  assert.equal(env.VITE_DEPLOYMENT_ENVIRONMENT, environment);
  assert.equal(typeof fetchImpl, 'function');
  assert.ok(env.DYNATRACE_API_TOKEN, 'Missing pre-production ingestion token');
  const field = {
    id: 'cf_smoke_product', label: 'Product', type: 'multiSelect',
    options: ['Synthetic old', 'Synthetic kept'], required: false, deleted: false,
  };
  const [from, kept] = field.options;
  const to = 'Synthetic new';
  const lead = {
    id: 'synthetic-rename-lead', version: 1, archived: true,
    customFields: { [field.id]: [from, kept] },
  };
  const leadPath = path('leads', lead.id);
  const base = memoryStore({
    [FIELD_SETTINGS_PATH]: { version: 2, customFields: [field] },
    [leadPath]: structuredClone(lead),
  });
  const email = 'rename-probe@example.invalid';
  const app = createApp({
    store: observableStore(base),
    bootstrapAdminEmails: [email],
    verifyToken: async uid => ({
      uid, email, email_verified: true, firebase: { sign_in_provider: 'google.com' },
    }),
  });
  const api = request(app);
  const auth = 'Bearer smoke-admin';
  await api.get('/api/v1/me').set('Authorization', auth).expect(200);
  const fields = '/api/v1/field-options';
  const { body: current } = await api.get(fields).set('Authorization', auth).expect(200);
  const { body: saved } = await api.patch(fields).set('Authorization', auth)
    .set('Idempotency-Key', randomUUID())
    .send({
      expectedVersion: current.version, values: current.values,
      renameChoice: { fieldId: field.id, from, to },
    }).expect(200);
  assert.deepEqual(saved.choiceRename, { status: 'Completed', updatedLeads: 0 });
  assert.deepEqual(saved.customFields[0].options, [to, kept]);
  // The dictionary changes. Existing stored keys and the lead version stay put.
  assert.deepEqual(base.dump()[leadPath], lead);
  assert.deepEqual((await base.get(leadPath)).customFields[field.id], [to, kept]);

  const events = (await base.query(path('telemetryOutbox')))
    .flatMap(row => [row.event, ...(row.additionalEvents ?? [])])
    .filter(event => event.type === type);
  assert.equal(events.length, 1);
  const [event] = events;
  assert.equal(event.data['leads.updated'], 0);
  assert.equal(event.data['event.id'], event.id);
  assert.equal(event.data['build.commit'], env.GITHUB_SHA);
  const payload = JSON.stringify(event);
  for (const value of [from, to, kept, field.id, lead.id, email, 'smoke-admin']) {
    assert.ok(!payload.includes(value), 'Sensitive fixture data in rename event');
  }

  // Never forward the other events created by sign-in and the settings edit.
  const key = path('telemetryOutbox', event.id);
  const outbox = memoryStore({ [key]: await base.get(key) });
  const stats = await deliverTelemetry({
    store: outbox, tenant: env.DYNATRACE_TENANT_URL, key: env.DYNATRACE_API_TOKEN,
    environment, fetchImpl,
  });
  const delivery = await outbox.get(key);
  assert.equal(stats.delivered, 1, 'Synthetic rename was not accepted (HTTP ' + delivery.lastStatus + ')');
  assert.equal(delivery.lastStatus, 202);
  return {
    eventId: event.id, eventType: type, commit: env.GITHUB_SHA,
    deploymentEnvironment: environment, synthetic: true,
    updatedLeads: event.data['leads.updated'], httpStatus: delivery.lastStatus,
  };
}

if (import.meta.main) {
  const receipt = await verifyProductEvent({ env: process.env, fetchImpl: fetch });
  await writeFile('product-event-verification.json', JSON.stringify(receipt) + '\n');
  console.log('Dynatrace accepted the committed synthetic Product rename event.');
}
