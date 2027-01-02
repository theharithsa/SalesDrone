import { randomUUID } from 'node:crypto';
import { hash, path } from './policy.js';

const memberSignal = (uid) => path('workspaceRevisions', hash(uid));
const leadPrefix = path('leads') + '/';
const taskPrefix = path('tasks') + '/';
const activityPrefix = path('activities') + '/';

// Observe reads already required for authorization. Record both sides of a
// reassignment, even when the new assignment removes the reader's access.
export function trackWorkspaceChanges(base) {
  const owners = new Map();
  const changed = new Set();
  const readers = new Set();
  function observe(key, value) {
    if (key.startsWith(leadPrefix) && value?.assignedToUid)
      owners.set(key.slice(leadPrefix.length), value.assignedToUid);
    return value;
  }
  function mark(key, value) {
    if (key.startsWith(leadPrefix)) {
      changed.add(key.slice(leadPrefix.length));
      if (value?.assignedToUid) readers.add(value.assignedToUid);
    } else if (key.startsWith(taskPrefix) || key.startsWith(activityPrefix)) {
      if (value?.leadId) changed.add(value.leadId);
      if (key.startsWith(taskPrefix) && value?.recipientUid) readers.add(value.recipientUid);
    }
  }
  return {
    tx: {
      ...base,
      get: async (key) => observe(key, await base.get(key)),
      async getAll(keys, fields) {
        const rows = await base.getAll(keys, fields);
        rows.forEach((row, i) => observe(keys[i], row));
        return rows;
      },
      async query(collection, options) {
        const rows = await base.query(collection, options);
        if (collection === path('leads'))
          for (const row of rows) observe(leadPrefix + row.id, row);
        return rows;
      },
      set(key, value) { mark(key, value); return base.set(key, value); },
      delete(key) { mark(key); return base.delete(key); },
    },
    flush() {
      for (const id of changed) if (owners.has(id)) readers.add(owners.get(id));
      for (const uid of readers) base.set(memberSignal(uid), { nonce: randomUUID() });
    },
  };
}

// One additional point read, in the same transaction as the existing epochs.
export async function revisionInputs(member, tx) {
  if (!member?.capabilities.includes('leads:read')) return { member };
  const personal = await tx.get(memberSignal(member.uid));
  return { member, changes: { ...tx.workspaceEpochs, personal: personal?.nonce } };
}

/** Bind the equality hint to effective policy. Never return counters or a reusable cursor. */
export function workspaceRevision(member, changes, preferences, encode) {
  if (!changes || !member?.capabilities.includes('leads:read')) return undefined;
  const inputs = [
    member.uid, member.version, member.scope, member.accessPolicyVersion,
    changes.personal, changes.config, preferences?.timezone, preferences?.dashboardField,
  ];
  if (member.scope === 'all') inputs.push(changes.leads, changes.tasks);
  return hash(encode(inputs, 'workspace-revision-v1'));
}
