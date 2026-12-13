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

export async function startChoiceRename(tx, current, updated, rename, id, at) {
  const oldField = current.customFields.find(field => field.id === rename.fieldId);
  const field = updated.customFields.find(field => field.id === rename.fieldId);
  if (!oldField || !field || oldField.deleted || field.deleted ||
      !['select', 'multiSelect'].includes(field.type) ||
      !oldField.options.includes(rename.from) || !field.options.includes(rename.from))
    throw new AppError(400, 'CHOICE_RENAME', 'Select an existing saved choice to rename.');
  if (rename.from === rename.to || field.options.some(option =>
    option !== rename.from && normalized(option) === normalized(rename.to)))
    throw new AppError(400, 'CHOICE_RENAME', 'Enter a different name that is not already a choice.');
  updated.customFields = updated.customFields.map(item => item.id === field.id ? {
    ...field, options: field.options.map(option => option === rename.from ? rename.to : option),
  } : item);
  return migratePage(tx, { ...rename, id, status: 'Pending', updatedLeads: 0 }, at);
}

export async function advanceChoiceRename(store, at) {
  if ((await store.get(CHOICE_RENAME_PATH))?.status !== 'Pending') return null;
  return store.run(async tx => {
    const job = await tx.get(CHOICE_RENAME_PATH);
    return job?.status === 'Pending' ? migratePage(tx, job, at) : null;
  });
}
