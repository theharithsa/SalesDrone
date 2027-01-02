import { AppError } from './contracts.js';
import { path } from './policy.js';

export const CHOICE_RENAME_PATH = path('settings', 'fieldChoiceRename');
const batchSize = 40;

export function readChoiceRename(job) {
  return job ? { status: job.status, updatedLeads: job.updatedLeads } : undefined;
}

async function migratePage(tx, job, at) {
  const fieldPath = 'customFields.' + job.fieldId;
  const matches = (operator, limit) => tx.query(path('leads'), {
    filters: [[fieldPath, operator, job.from]], order: '__name__', limit,
  });
  // Both legacy strings and current arrays have separate single-field indexes.
  const scalars = await matches('==', batchSize + 1);
  const arrays = scalars.length <= batchSize
    ? await matches('array-contains', batchSize + 1 - scalars.length)
    : [];
  const leads = [...scalars, ...arrays].slice(0, batchSize);
  for (const lead of leads) {
    const value = lead.customFields[job.fieldId];
    const renamed = Array.isArray(value)
      ? [...new Set(value.map(option => option === job.from ? job.to : option))]
      : job.to;
    tx.set(path('leads', lead.id), {
      ...lead,
      customFields: { ...lead.customFields, [job.fieldId]: renamed },
      version: lead.version + 1,
      updatedAt: at,
    });
  }
  const updatedLeads = job.updatedLeads + leads.length;
  const next = scalars.length + arrays.length > batchSize
    ? { ...job, updatedLeads }
    : { id: job.id, status: 'Completed', updatedLeads, completedAt: at };
  tx.set(CHOICE_RENAME_PATH, next);
  return readChoiceRename(next);
}

const normalized = value => value.normalize('NFKC').toLowerCase();

// Old pending jobs may drain after upgrade. New changes never rewrite leads.
export function startChoiceRename(current, updated, rename) {
  const choices = config => config.values[rename.fieldId] ?? config.customFields.find(f =>
    f.id === rename.fieldId && !f.deleted && ['select','multiSelect'].includes(f.type))?.options;
  const list = choices(updated);
  if (!choices(current)?.includes(rename.from) || !list?.includes(rename.from) ||
      ({stage:['New'], outcome:['Connected','No answer'], disposition:['None','Do not contact']})[rename.fieldId]?.includes(rename.from))
    throw new AppError(400,'CHOICE_RENAME','Choose an editable saved value.');
  if (rename.from === rename.to || list.some(v=>v !== rename.from && normalized(v)===normalized(rename.to)))
    throw new AppError(400,'CHOICE_RENAME','Use a different, unique name.');
  list[list.indexOf(rename.from)] = rename.to;
}

export async function advanceChoiceRename(store, at) {
  if ((await store.get(CHOICE_RENAME_PATH))?.status !== 'Pending') return null;
  return store.run(async tx => {
    const job = await tx.get(CHOICE_RENAME_PATH);
    return job?.status === 'Pending' ? migratePage(tx, job, at) : null;
  });
}
