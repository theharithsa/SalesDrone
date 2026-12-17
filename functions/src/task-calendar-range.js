import { localParts } from './automatic-reminders.js';
import { AppError, IsoDate } from './contracts.js';
import { DAY_MS } from './durations.js';
import { datePlus } from './email-policy.js';
import { validateTimezone } from './policy.js';

export const maxCalendarDays = 42;

export function taskCalendarRange(query) {
  const { dueFrom, dueUntil, dueTimezone } = query;
  if ([dueFrom, dueUntil, dueTimezone].every(value => value === undefined)) return null;

  const days = (Date.parse(dueUntil) - Date.parse(dueFrom)) / DAY_MS;
  if (query.view !== 'accessible' ||
      !IsoDate.safeParse(dueFrom).success || !IsoDate.safeParse(dueUntil).success ||
      dueFrom < '0001-01-03' || dueUntil > '9999-12-29' ||
      days < 1 || days > maxCalendarDays ||
      (query.state && !['Pending', 'Completed', 'Cancelled'].includes(query.state))) {
    throw new AppError(400, 'FILTER', 'Choose an accessible task range of 1 to 42 calendar days and an optional task status.');
  }

  if (typeof dueTimezone !== 'string' || !/^[A-Za-z][A-Za-z0-9_+./-]{0,99}$/.test(dueTimezone)) {
    throw new AppError(400, 'TIMEZONE', 'Choose a valid IANA timezone');
  }
  validateTimezone(dueTimezone);
  return { from: dueFrom, until: dueUntil, timezone: dueTimezone };
}

export function calendarDueFilters({ from, until }) {
  // Old API callers can store explicit offsets. Cover the selected civil days
  // across both the display zone and the timestamp's original offset, then
  // narrow by calendar day before loading linked leads or members.
  return [['dueAt', '>=', datePlus(from, -2)], ['dueAt', '<', datePlus(until, 2)]];
}

export function calendarIncludesDue({ from, until, timezone }, dueAt) {
  if (typeof dueAt !== 'string' || !Number.isFinite(Date.parse(dueAt))) return false;
  const date = localParts(dueAt, timezone).date.padStart(10, '0');
  return date >= from && date < until;
}
