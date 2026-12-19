import type { Lead, Task } from './types';

export type Company = {
  key: string;
  name: string;
  leadCount: number;
  openTaskCount: number;
  assignedToUid: string | null;
  multipleOwners: boolean;
  contactName: string | null;
  lastContactAt: string | null;
  hasMoreLeads: boolean;
};

// A summary page counts its own lead slice. Never mutate a cached response.
export function mergeCompanies(previous: Company[], incoming: Company[]) {
  const groups = new Map(previous.map(item => [item.key, item]));
  for (const item of incoming) {
    const prior = groups.get(item.key);
    if (!prior?.hasMoreLeads) {
      groups.set(item.key, item);
      continue;
    }
    const multipleOwners = prior.multipleOwners || item.multipleOwners || prior.assignedToUid !== item.assignedToUid;
    const latest = (item.lastContactAt || '') > (prior.lastContactAt || '') ? item : prior;
    groups.set(item.key, {
      ...prior,
      leadCount: prior.leadCount + item.leadCount,
      openTaskCount: prior.openTaskCount + item.openTaskCount,
      multipleOwners, assignedToUid: multipleOwners ? null : prior.assignedToUid,
      lastContactAt: latest.lastContactAt,
      contactName: latest.lastContactAt ? latest.contactName : prior.contactName || item.contactName,
      hasMoreLeads: item.hasMoreLeads,
    });
  }
  return [...groups.values()];
}

export function demoCompanies(leads: Lead[], tasks: Task[], search: string) {
  const pending = new Map<string, number>();
  for (const t of tasks) {
    if (t.leadId && !t.deleted && t.state === 'Pending')
      pending.set(t.leadId, (pending.get(t.leadId) || 0) + 1);
  }
  const rows = leads.flatMap(lead => {
    const name = lead.company?.trim();
    const key = name?.toLowerCase();
    if (!key || lead.archived || !key.startsWith(search.trim().toLowerCase())) return [];
    return [{
      key, name, leadCount: 1, openTaskCount: pending.get(lead.id) || 0,
      assignedToUid: lead.assignedToUid || null, multipleOwners: false,
      contactName: lead.name || null, lastContactAt: lead.lastContactAt || null, hasMoreLeads: true,
    }];
  });
  return mergeCompanies([], rows).map(row => ({ ...row, hasMoreLeads: false }))
    .sort((a,b) => a.key.localeCompare(b.key));
}
