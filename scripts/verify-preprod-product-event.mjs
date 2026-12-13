// Exercise the same rename transaction and CloudEvents exporter with synthetic
// data in memory. The pre-production deploy account never writes a live lead.
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { memoryStore } from '../functions/src/store.js';
import { observableStore } from '../functions/src/observable-store.js';
import { startChoiceRename } from '../functions/src/field-choice-rename.js';
import { path } from '../functions/src/policy.js';
import { deliverTelemetry } from '../functions/src/telemetry-outbox.js';

assert.equal(process.env.VITE_DEPLOYMENT_ENVIRONMENT, 'pre-production');
const field = { id: 'cf_smoke_product', type: 'multiSelect', options: ['Synthetic old', 'Synthetic kept'] };
const current = { customFields: [field] };
const updated = structuredClone(current);
const base = memoryStore({
  [path('leads', 'synthetic')]: {
    id: 'synthetic', version: 1, archived: true,
    customFields: { [field.id]: ['Synthetic old', 'Synthetic kept'] },
  },
});
const store = observableStore(base);
const status = await store.run(tx => startChoiceRename(tx, current, updated,
  { fieldId: field.id, from: 'Synthetic old', to: 'Synthetic new' },
  'preprod-product-smoke', new Date().toISOString()));
assert.deepEqual(status, { status: 'Completed', updatedLeads: 1 });
assert.deepEqual((await base.get(path('leads', 'synthetic'))).customFields[field.id], ['Synthetic new', 'Synthetic kept']);
const type = 'com.avinyatech.salesdrone.settings.choice_renamed';
const receipts = (await base.query(path('telemetryOutbox'))).filter(row => row.event.type === type);
assert.equal(receipts.length, 1);
const [receipt] = receipts;
// Send only this feature-specific event. Tag it as synthetic in the exporter.
const outbox = memoryStore({ [path('telemetryOutbox', receipt.id)]: receipt });
assert.equal(receipt.event.data['leads.updated'], 1);
assert.doesNotMatch(JSON.stringify(receipt.event), /Synthetic old|Synthetic new|Synthetic kept|cf_smoke_product/);
const stats = await deliverTelemetry({
  store: outbox, tenant: process.env.DYNATRACE_TENANT_URL,
  key: process.env.DYNATRACE_API_TOKEN, environment: 'pre-production',
});
const delivery = await outbox.get(path('telemetryOutbox', receipt.id));
await writeFile('product-event-verification.json', JSON.stringify({
  eventId: receipt.id, eventType: type, commit: process.env.GITHUB_SHA,
  deploymentEnvironment: 'pre-production', synthetic: true, updatedLeads: 1, httpStatus: delivery.lastStatus,
}) + '\n');
assert.equal(stats.delivered, 1);
assert.equal(delivery.lastStatus, 202);
console.log('Dynatrace accepted the committed synthetic Product rename event.');
