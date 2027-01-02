import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  appendUniqueRows,
  readLeadWindow,
  retainLeadSelection,
} from '../apps/web/src/lib/lead-pagination.ts';
test('overlapping/replayed pages do not duplicate leads and retain updated data in stable order', () => {
  const first = [
    { id: 'a', version: 1 },
    { id: 'b', version: 1 },
  ];
  const next = [
    { id: 'b', version: 2 },
    { id: 'c', version: 1 },
  ];
  const merged = appendUniqueRows(first, next);
  assert.deepEqual(merged, [first[0], next[0], next[1]]);
  assert.deepEqual(appendUniqueRows(merged, next), merged);
  assert.deepEqual(first, [
    { id: 'a', version: 1 },
    { id: 'b', version: 1 },
  ]);
});
test('sparse empty pages preserve loaded rows, allowing the caller to follow the next cursor', () => {
  const rows = [{ id: 'a', version: 1 }];
  assert.deepEqual(appendUniqueRows(rows, []), rows);
  assert.deepEqual(appendUniqueRows([], []), []);
});
test('pagination preserves selection, without selecting new rows or retaining changed/missing records', () => {
  const before = new Map([
    ['a', 1],
    ['b', 2],
    ['removed', 1],
  ]);
  const selection = new Set(['a', 'b', 'removed']);
  const rows = [
    { id: 'a', version: 1 },
    { id: 'b', version: 3 },
    { id: 'new', version: 1 },
  ];
  assert.deepEqual([...retainLeadSelection(selection, before, rows)], ['a']);
  assert.deepEqual([...selection], ['a', 'b', 'removed']);
});

test('a detail refresh rebuilds a deeper list from fresh cursors and drops removed leads', async () => {
  const calls: [number, string | null][] = [];
  const fresh = Array.from({ length: 143 }, (_, index) => ({ id: String(index + 1) }));
  const result = await readLeadWindow(async (limit, cursor) => {
    calls.push([limit, cursor]);
    const start = cursor ? 100 : 0;
    return { items: fresh.slice(start, start + limit), nextCursor: cursor ? null : 'fresh' };
  }, null, false, { count: 144, requests: 5 });
  assert.deepEqual(calls, [[100, null], [44, 'fresh']]);
  assert.deepEqual(result.items, fresh);
  assert.equal(result.nextCursor, null);
});

test('lead refresh limits sparse scans to the loaded window and keeps a continuation', async () => {
  const result = await readLeadWindow(async (_, cursor) => ({
    items: [{ id: cursor ?? 'first' }], nextCursor: cursor ? 'later' : 'second',
  }), null, false, { count: 60, requests: 2 });
  assert.deepEqual(result, { items: [{ id: 'first' }, { id: 'second' }], nextCursor: 'later', requests: 2 });
});

test('normal lead paging keeps the 30 row request and stops at the first search match', async () => {
  const result = await readLeadWindow(async (limit, cursor) => {
    assert.equal(limit, 30);
    return { items: cursor === 'next' ? [{ id: 'match' }] : [], nextCursor: 'next' };
  }, 'original', true);
  assert.equal(result.requests, 2);
  assert.deepEqual(result.items, [{ id: 'match' }]);
});

test('a second refresh keeps a window consolidated into one request', async () => {
  const leads = Array.from({ length: 60 }, (_, i) => ({ id: String(i) }));
  const page = async (limit: number) => ({ items: leads.slice(0, limit), nextCursor: 'more' });
  const first = await readLeadWindow(page, null, false, { count: 60, requests: 2 });
  assert.equal(first.requests, 1);
  const second = await readLeadWindow(page, null, false, { count: first.items.length, requests: first.requests });
  assert.deepEqual(second.items, leads);
});
