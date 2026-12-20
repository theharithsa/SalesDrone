import { path, scopeFilters, hash } from './policy.js';

// The existing leadId/state/id task index supports one projected query per
// batch. Never scan the workspace task list or include personal reminders.
async function pendingCounts(store, leads) {
  const counts = new Map();
  const add = (key, count) => counts.set(key, (counts.get(key) || 0) + count);
  const filters = ids => [['leadId', 'in', ids], ['state', '==', 'Pending']];
  for (let i = 0; i < leads.length; i += 30) {
    const batch = leads.slice(i, i + 30);
    const keys = new Map(batch.map(l => [l.id, l.companyNormalized]));
    const tasks = await store.query(path('tasks'), {
      filters: filters([...keys.keys()]), fields: ['leadId', 'deleted'], limit: 121,
    });
    if (tasks.length <= 120) {
      for (const task of tasks) if (!task.deleted) add(keys.get(task.leadId), 1);
      continue;
    }
    // Dense batches only. Task deletion atomically changes state to Cancelled.
    // Count by group instead of downloading an unbounded number of task rows.
    const groups = new Map();
    for (const [id, key] of keys) {
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(id);
    }
    const entries = [...groups];
    for (let j = 0; j < entries.length; j += 4) {
      await Promise.all(entries.slice(j, j + 4).map(async ([key, ids]) => {
        add(key, await store.count(path('tasks'), filters(ids)));
      }));
    }
  }
  return counts;
}

export async function companySummaries(store, member, { search, limit, cursor, hiddenFields, seal, open }) {
  const filters = [...scopeFilters(member), ['archived', '==', false],
    ['companyNormalized', search ? '>=' : '>', search]];
  const binding = hash(JSON.stringify(['company-summary-v1', member.uid, member.version,
    member.accessPolicyVersion, filters, hiddenFields]));
  const after = cursor ? open(cursor, binding) : undefined;
  const fields = ['id', 'company', 'companyNormalized', 'assignedToUid', 'name', 'lastContactAt']
    .filter(field => !hiddenFields.includes(field));
  const rows = await store.query(path('leads'), {
    filters, fields, order: 'companyNormalized', after, limit: limit + 1,
  });
  const leads = rows.filter(row => row.companyNormalized.startsWith(search));
  const next = leads.length > limit ? leads.pop() : null;
  const counts = await pendingCounts(store, leads);
  const companies = new Map();
  for (const lead of leads) {
    const key = lead.companyNormalized;
    const owner = lead.assignedToUid || null;
    if (!companies.has(key)) companies.set(key, {
      key, name: lead.company, leadCount: 0, openTaskCount: counts.get(key) || 0,
      assignedToUid: owner, multipleOwners: false, contactName: null, lastContactAt: null,
      hasMoreLeads: next?.companyNormalized === key,
    });
    const item = companies.get(key);
    item.leadCount++;
    if (item.assignedToUid !== owner) {
      item.multipleOwners = true;
      item.assignedToUid = null;
    }
    if (!item.lastContactAt && !item.contactName && lead.name) item.contactName = lead.name;
    if (lead.lastContactAt && (!item.lastContactAt || lead.lastContactAt > item.lastContactAt)) {
      item.lastContactAt = lead.lastContactAt;
      item.contactName = lead.name || null;
    }
  }
  // Key + id carries a split company forward instead of skipping its remaining leads.
  const last = leads.at(-1);
  return { items: [...companies.values()], nextCursor: next ? seal([last.companyNormalized, last.id], binding) : null };
}
