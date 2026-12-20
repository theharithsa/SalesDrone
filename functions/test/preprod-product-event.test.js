import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BUILD_COMMIT } from '../src/version.js';
import { verifyProductEvent } from '../../scripts/verify-preprod-product-event.mjs';

const env = {
  VITE_DEPLOYMENT_ENVIRONMENT: 'pre-production',
  DYNATRACE_TENANT_URL: 'https://fixture.live.dynatrace.com',
  DYNATRACE_API_TOKEN: 'test-only',
  GITHUB_SHA: BUILD_COMMIT,
};

test('Product verification sends only the committed rename and records its exact receipt', async () => {
  const sent = [];
  const receipt = await verifyProductEvent({ env, fetchImpl: async (url, options) => {
    sent.push({ url, options });
    return new Response(null, { status: 202 });
  } });
  assert.equal(sent.length, 1);
  const [{ url, options }] = sent;
  assert.equal(url, env.DYNATRACE_TENANT_URL + '/api/v2/bizevents/ingest');
  assert.equal(options.headers['Content-Type'], 'application/cloudevent+json');
  const event = JSON.parse(options.body);
  assert.equal(event.type, 'com.avinyatech.salesdrone.settings.choice_renamed');
  assert.equal(event.data['data.synthetic'], true);
  assert.equal(event.data['deployment.environment.name'], 'pre-production');
  assert.equal(event.data['leads.updated'], 0);
  assert.equal(event.data['build.commit'], BUILD_COMMIT);
  assert.doesNotMatch(options.body, /Synthetic |cf_smoke|synthetic-rename|example\.invalid|smoke-admin|test-only/);
  assert.deepEqual(receipt, {
    eventId: event.id, eventType: event.type, commit: BUILD_COMMIT,
    deploymentEnvironment: 'pre-production', synthetic: true, updatedLeads: 0, httpStatus: 202,
  });
});

test('Product verification refuses production and stale builds before any delivery', async () => {
  let calls = 0;
  const fetchImpl = async () => { calls++; return new Response(null, { status: 202 }); };
  for (const overrides of [{ VITE_DEPLOYMENT_ENVIRONMENT: 'production' }, { GITHUB_SHA: 'stale' }]) {
    await assert.rejects(verifyProductEvent({ env: { ...env, ...overrides }, fetchImpl }), assert.AssertionError);
  }
  assert.equal(calls, 0);
});

test('Product verification fails when Dynatrace rejects the synthetic event', async () => {
  await assert.rejects(verifyProductEvent({
    env, fetchImpl: async () => new Response(null, { status: 403 }),
  }), /not accepted \(HTTP 403\)/);
});
