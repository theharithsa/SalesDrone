/** Preserve order, update overlapping IDs, and never render a lead twice. */
export function appendUniqueRows<T extends { id: string }>(
  loaded: T[],
  incoming: T[],
): T[] {
  return [
    ...new Map([...loaded, ...incoming].map((row) => [row.id, row])).values(),
  ];
}
/** Appending a page keeps selection; changing/removing a selected record clears it. */
export function retainLeadSelection(
  selected: Set<string>,
  before: Map<string, number>,
  rows: { id: string; version: number }[],
): Set<string> {
  return new Set(
    rows
      .filter(
        (row) => selected.has(row.id) && before.get(row.id) === row.version,
      )
      .map((row) => row.id),
  );
}

/**
 * Revalidate only the window already loaded in the worksheet. Starting with a
 * fresh cursor keeps removed or out-of-scope leads out of the restored rows.
 * A normal Back doesn't call this. A detail refresh can use larger pages.
 */
export async function readLeadWindow<T extends { id: string }>(
  fetchPage: (limit: number, cursor: string | null) => Promise<{ items: T[]; nextCursor: string | null }>,
  cursor: string | null,
  search: boolean,
  loaded?: { count: number; requests: number },
) {
  // A consolidated refresh may fetch several original pages in one call.
  const previous = loaded && (loaded.count > 30 || loaded.requests > 1) ? loaded : undefined;
  const target = Math.max(30, previous?.count ?? 0);
  const budget = previous?.requests ?? (search ? 10 : 1);
  let items: T[] = [];
  let requests = 0;
  do {
    const result = await fetchPage(Math.min(100, target - items.length), cursor);
    requests++;
    items = appendUniqueRows(items, result.items);
    cursor = result.nextCursor;
    // Normal search skips empty scan pages only. Refresh may also need
    // several non-empty pages to recover an existing deep selection.
    if (items.length >= target || (!previous && items.length)) break;
  } while (cursor && requests < budget);
  return { items, nextCursor: cursor, requests };
}
