import { localParts } from './automatic-reminders.js';
import { datePlus, weekStart } from './email-policy.js';

const weeksShown = 13;
const retentionDays = weeksShown * 7 + 7;
const defaultTimezone = 'Asia/Kolkata';
const activityPath = uid => 'users/' + uid + '/profileActivity/summary';
const profilePath = uid => 'users/' + uid;

function streakThrough(dates, carry = { date: null, days: 0 }, best = 0) {
  let { date, days } = carry;
  for (const next of dates) {
    days = date && datePlus(date, 1) === next ? days + 1 : 1;
    date = next;
    best = Math.max(best, days);
  }
  return { date, days, best };
}

export function addActivityDay(previous, date) {
  const counts = { ...(previous?.counts || {}) };
  counts[date] = (counts[date] || 0) + 1;
  const dates = Object.keys(counts).sort();
  const cutoff = datePlus(dates.at(-1), -retentionDays + 1);
  const older = dates.filter(day => day < cutoff);
  const { date: compactedDate, days: compactedDays, best } =
    streakThrough(older, previous?.carry, previous?.best || 0);
  for (const day of older) delete counts[day];
  const carry = { date: compactedDate, days: compactedDays };
  return { counts, carry, best: streakThrough(Object.keys(counts).sort(), carry, best).best };
}

export async function recordProfileActivity(tx, uid, at, preferences) {
  const [profile, previous] = preferences
    ? [preferences, await tx.get(activityPath(uid))]
    : await tx.getAll([profilePath(uid), activityPath(uid)]);
  const day = localParts(at, profile?.timezone || defaultTimezone).date;
  tx.set(activityPath(uid), addActivityDay(previous, day));
}

export async function profileActivity(store, uid, at) {
  const [profile, current] = await store.getAll([profilePath(uid), activityPath(uid)]);
  const timezone = profile?.timezone || defaultTimezone;
  const today = localParts(at, timezone).date;
  const from = datePlus(weekStart(today), -(weeksShown - 1) * 7);
  const counts = current?.counts || {};
  const days = [];
  for (let date = from; date <= today; date = datePlus(date, 1)) {
    days.push({ date, count: counts[date] || 0 });
  }
  const activeDates = Object.keys(counts).filter(date => date <= today).sort();
  const { date, days: streak } = streakThrough(activeDates, current?.carry);
  return {
    timezone,
    currentStreak: date && date >= datePlus(today, -1) ? streak : 0,
    bestStreak: current?.best || 0,
    days,
  };
}
