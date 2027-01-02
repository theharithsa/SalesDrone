import { randomUUID } from 'node:crypto';
import { AppError } from './contracts.js';
import { FIELD_SETTINGS_PATH } from './field-options.js';

// Existing indexed values become immutable keys in place. A rename changes
// only the dictionary, so old clients, history and archived rows stay readable.
const options = (config) => ({
  ...config.values,
  ...Object.fromEntries(
    config.customFields
      .filter((f) => !f.deleted && ['select', 'multiSelect'].includes(f.type))
      .map((f) => [f.id, f.options]),
  ),
});
export async function updateReferences(tx, current, next, explicit) {
  const registry = { ...(await tx.get(FIELD_SETTINGS_PATH))?.choiceRefs };
  const before = options(current);
  let changed = false;
  for (const [field, labels] of Object.entries(options(next))) {
    if (field === 'countryCode') continue; // dialling prefixes are actual numbers
    const previous = before[field] || [];
    const entries = registry[field] || previous.map((label) => ({ key: label, label }));
    const removed = previous.filter((label) => !labels.includes(label));
    const added = labels.filter((label) => !previous.includes(label));
    if (
      removed.length &&
      added.length &&
      (explicit || registry[field] || current.version > 1 || removed.length === added.length)
    ) {
      if (
        removed.length !== 1 ||
        added.length !== 1 ||
        (explicit &&
          (explicit.fieldId !== field || explicit.from !== removed[0] || explicit.to !== added[0]))
      ) {
        throw new AppError(
          400,
          'CHOICE_RENAME',
          'Rename one choice at a time. Save additions and removals separately.',
        );
      }
      const entry = entries.find((e) => e.label === removed[0]);
      if (
        !entry ||
        entries.some((e) => e !== entry && (e.key === added[0] || e.label === added[0]))
      )
        throw new AppError(
          400,
          'CHOICE_RENAME',
          'This name belongs to another saved choice. Use a unique name.',
        );
      entry.label = added[0];
      changed = true;
    }
    for (const label of labels) {
      if (entries.some((e) => e.label === label)) continue;
      if (entries.some((e) => e.key === label))
        throw new AppError(
          400,
          'CHOICE_RENAME',
          'A previous choice uses this key. Choose a different name.',
        );
      entries.push({ key: 'opt_' + randomUUID(), label });
    }
    registry[field] = entries;
  }
  if (
    Buffer.byteLength(JSON.stringify(registry)) + Buffer.byteLength(JSON.stringify(next)) >
    800000
  )
    throw new AppError(400, 'CHOICE_LIMIT', 'The workspace choice dictionary is full.');
  tx.set(FIELD_SETTINGS_PATH, { ...next, choiceRefs: registry });
  return changed;
}

function kind(path) {
  return path.match(
    /^workspaces\/[^/]+\/(leads|leadTransitions|activities|settings\/leadResearch)(?:\/[^/]+)?$/,
  )?.[1];
}
const stageFields = new Set([
  'from',
  'to',
  'convertedStages',
  'failedStages',
  'archiveReviewStages',
]);
function convert(refs, key, value, encode) {
  const field =
    key === 'lastCallOutcome'
      ? 'outcome'
      : stageFields.has(key)
        ? 'stage'
        : key.replace(/^customFields\./, '');
  const entries = refs[field];
  if (!Array.isArray(entries)) return value;
  if (Array.isArray(value)) return [...new Set(value.map((v) => convert(refs, key, v, encode)))];
  const entry = entries.find((e) => (encode ? e.label : e.key) === value);
  return entry ? (encode ? entry.key : entry.label) : value;
}
function transform(refs, data, encode = false) {
  if (!data || !refs) return data;
  for (const key of Object.keys(data)) {
    if (key === 'customFields') transform(refs, data[key], encode);
    else data[key] = convert(refs, key, data[key], encode);
  }
  return data;
}

// One snapshot per transaction. Outside transactions only coalesce concurrent
// reads, never reuse settings from a previous request.
export function choiceReader(raw, transactional = false) {
  let pending;
  const settings = async () => {
    const load = (pending ??= raw.get(FIELD_SETTINGS_PATH));
    try {
      return await load;
    } finally {
      if (!transactional && pending === load) pending = undefined;
    }
  };
  const refs = async () => (await settings())?.choiceRefs;
  const filters = (dict, list = []) =>
    dict ? list.map(([k, op, v]) => [k, op, convert(dict, k, v, true)]) : list;
  const writes = [];
  return {
    ...raw,
    async get(p) {
      if (p === FIELD_SETTINGS_PATH) return structuredClone(await settings());
      if (!kind(p)) return raw.get(p);
      const [dict, row] = await Promise.all([refs(), raw.get(p)]);
      return transform(dict, row);
    },
    async getAll(paths, fields) {
      const rows = await raw.getAll(paths, fields);
      if (!paths.some(kind)) return rows;
      const dict = await refs();
      return rows.map((row, i) => (kind(paths[i]) ? transform(dict, row) : row));
    },
    async query(p, opts = {}) {
      if (!kind(p)) return raw.query(p, opts);
      const dict = await refs();
      const rows = await raw.query(p, { ...opts, filters: filters(dict, opts.filters) });
      return rows.map((row) => transform(dict, row));
    },
    async count(p, list) {
      return raw.count(p, kind(p) ? filters(await refs(), list) : list);
    },
    async scan(p, opts) {
      const rows = await raw.scan(p, opts);
      if (kind(p)) {
        const dict = await refs();
        for (const row of rows) transform(dict, row.data);
      }
      return rows;
    },
    ...(transactional
      ? {
          set(p, data) {
            writes.push([p, structuredClone(data)]);
          },
          delete(p) {
            writes.push([p]);
          },
          async commitChoices() {
            const dict = writes.some(([p, v]) => v && kind(p)) ? await refs() : null;
            for (const [p, data] of writes) {
              if (data === undefined) raw.delete(p);
              else raw.set(p, kind(p) ? transform(dict, data, true) : data);
            }
          },
        }
      : {}),
  };
}
