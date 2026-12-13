import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = readFileSync('apps/web/public/rum-bootstrap.js', 'utf8');
const origin = 'https://salesdrone.in';
const fixture = 'synthetic-lead-privacy-99';
const avatar = 'https://firebasestorage.googleapis.com/v0/b/sales-drone-avinya.firebasestorage.app/o/public%2Flead-avatars%2Fv1%2Fsd-04.png';

function loadModifier() {
  let modify: ((entry: Record<string, unknown>) => Record<string, unknown>) | undefined;
  let privacyReady = false;
  runInNewContext(source, {
    URL, Event, location: new URL(origin),
    window: {
      dynatrace: { addEventModifier: (callback: typeof modify) => { modify = callback; } },
      dtrum: { disableSessionReplay() { privacyReady = !!modify; } },
      dispatchEvent() { assert.ok(privacyReady); },
    },
    document: {
      createElement: () => ({}), documentElement: { dataset: {} },
      head: { appendChild: (element: { onload: () => void }) => element.onload() },
    },
  });
  assert.ok(modify);
  return modify;
}

test('browser scrubs lead route IDs and avatar query values before sending RUM events', () => {
  const input = Object.freeze({
    'url.full': avatar + '?alt=media&token=fictional#fragment',
    'page.url.full': origin + '/leads/' + fixture + '?q=example',
    'view.url.full': origin + '/leads/' + fixture + '#fragment',
    'page.detected_name': '/leads/' + fixture,
    'view.detected_name': '/leads/' + fixture,
    'view.source.detected_name': '/leads/' + fixture,
    'trace.id': 'synthetic-correlation',
  });
  const modify = loadModifier();
  const modified = modify(input);
  assert.deepEqual({ ...modified }, {
    'url.full': avatar,
    'page.url.full': origin + '/leads/:id',
    'view.url.full': origin + '/leads/:id',
    'page.detected_name': '/leads/:id',
    'view.detected_name': '/leads/:id',
    'view.source.detected_name': '/leads/:id',
    'trace.id': 'synthetic-correlation',
  });
  assert.equal(
    modify({ 'url.full': '/api/v1/leads/' + fixture + '/tasks/example?cursor=fictional' })['url.full'],
    '/api/v1/leads/:id',
  );
});

test('browser preserves unrelated resources and static lead operations', () => {
  const modify = loadModifier();
  for (const safe of [
    origin + '/leads',
    origin + '/api/v1/leads/batch/preview',
    'https://other.example/leads/private',
    avatar.replace('public%2Flead-avatars', 'unrelated') + '?example=1',
    'leads',
  ]) assert.equal(modify({ 'url.full': safe })['url.full'], safe);
});
