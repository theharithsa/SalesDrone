import { AppError } from './contracts.js';
import { DAY_MS } from './durations.js';
import { canReadLead, hash, path, requireMember } from './policy.js';

const calendarWindowDays = 30;
const maxCalendarCandidates = 100;
const utcStamp = value => new Date(value).toISOString().slice(0, 19).replace(/[-:]/g, '') + 'Z';
function escapeText(value) {
  const safe = Array.from(value).filter(character => {
    const code = character.codePointAt(0);
    return (code >= 32 && code !== 127) || '\r\n\t'.includes(character);
  }).join('');
  return safe.replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/[,;]/g, character => '\\' + character);
}

function foldLine(line) {
  let folded = '';
  let lineBytes = 0;
  for (const character of line) {
    const size = Buffer.byteLength(character);
    if (lineBytes + size > 75) {
      folded += '\r\n ';
      lineBytes = 1;
    }
    folded += character;
    lineBytes += size;
  }
  return folded;
}

export function serializeCalendar(entries) {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SalesDrone//Personal Tasks//EN', 'CALSCALE:GREGORIAN'];
  for (const task of entries) {
    lines.push(
      'BEGIN:VEVENT',
      'UID:' + hash('salesdrone:calendar:task:' + task.id) + '@salesdrone.in',
      'DTSTAMP:' + utcStamp(task.revisedAt),
      'DTSTART:' + utcStamp(task.dueAt),
      'SEQUENCE:' + task.sequence,
      'SUMMARY:' + escapeText(task.summary),
      'END:VEVENT',
    );
  }
  return [...lines, 'END:VCALENDAR'].map(foldLine).join('\r\n') + '\r\n';
}

export async function personalCalendarEntries(store, identity, at) {
  return store.run(tx => calendarEntriesInTransaction(tx, identity, at));
}

export async function calendarEntriesInTransaction(tx, identity, at) {
  const start = Date.parse(at);
  const end = start + calendarWindowDays * DAY_MS;
  // Accommodate old ISO timestamps expressed with an explicit UTC offset.
  const lower = new Date(start - DAY_MS).toISOString().slice(0, 19);
  const upper = new Date(end + DAY_MS).toISOString().slice(0, 19);
  const member = await requireMember(tx, identity, 'leads:read');
  const records = await tx.query(path('tasks'), {
    filters: [['recipientUid', '==', member.uid], ['state', '==', 'Pending'], ['dueAt', '>=', lower], ['dueAt', '<', upper]],
    order: 'dueAt',
    limit: maxCalendarCandidates + 1,
    fields: ['id', 'leadId', 'creatorUid', 'dueAt', 'createdAt', 'updatedAt', 'version', 'kind', 'deleted'],
  });
  if (records.length > maxCalendarCandidates)
    throw new AppError(413, 'CALENDAR_LIMIT', 'Too many pending tasks for one calendar download. Review your upcoming tasks and try again.');

  const candidates = records.filter(task => {
    const due = Date.parse(task.dueAt);
    return !task.deleted && due >= start && due < end &&
      (task.leadId || task.creatorUid === member.uid);
  });
  const ids = [...new Set(candidates.flatMap(task => task.leadId ? [task.leadId] : []))];
  const leads = await tx.getAll(ids.map(id => path('leads', id)), ['assignedToUid', 'archived', 'doNotContact', 'needsReview']);
  const byId = new Map(ids.map((id, index) => [id, leads[index]]));
  return candidates.filter(task => {
    if (!task.leadId) return true;
    const lead = byId.get(task.leadId);
    return canReadLead(member, lead) && !lead.archived &&
      (task.kind !== 'outreach' || (!lead.doNotContact && !lead.needsReview));
  }).map(task => ({
    id: task.id,
    dueAt: task.dueAt,
    revisedAt: [task.updatedAt, task.createdAt, task.dueAt].find(value => Number.isFinite(Date.parse(value))),
    sequence: Number.isSafeInteger(task.version) && task.version > 0 ? Math.min(task.version, 2_147_483_647) : 0,
    summary: task.leadId ? 'SalesDrone task' : 'SalesDrone reminder',
  })).sort((a, b) => Date.parse(a.dueAt) - Date.parse(b.dueAt) || a.id.localeCompare(b.id));
}
