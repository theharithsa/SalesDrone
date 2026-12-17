export const calendarViews = ['Day', 'Week', 'Month', 'Agenda'] as const;
export type CalendarView = typeof calendarViews[number];

export function dayInTimezone(instant: string | number, timezone: string) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date(instant));
  return ['year', 'month', 'day'].map(type => parts.find(part => part.type === type)!.value).join('-');
}

const asUtcDate = (day: string) => new Date(day + 'T00:00:00Z');
export function addCalendarDays(day: string, amount: number) {
  const date = asUtcDate(day);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

export function calendarWeek(day: string) {
  return addCalendarDays(day, -(asUtcDate(day).getUTCDay() + 6) % 7);
}

export function calendarRange(day: string, view: CalendarView) {
  const from = view === 'Month' ? calendarWeek(day.slice(0, 7) + '-01') :
    view === 'Week' ? calendarWeek(day) : day;
  const length = view === 'Month' ? 42 : view === 'Day' ? 1 : 7;
  return {
    from,
    until: addCalendarDays(from, length),
    days: Array.from({ length }, (_, index) => addCalendarDays(from, index)),
  };
}

export function moveCalendarDay(day: string, view: CalendarView, direction: number) {
  if (view !== 'Month') return addCalendarDays(day, direction * (view === 'Day' ? 1 : 7));
  const date = asUtcDate(day);
  const original = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + direction + 1, 0);
  date.setUTCDate(Math.min(original, date.getUTCDate()));
  return date.toISOString().slice(0, 10);
}

export function formatCalendarDay(day: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat('en-IN', { ...options, timeZone: 'UTC' }).format(asUtcDate(day));
}

export function calendarHeading(day: string, view: CalendarView) {
  const month = { month: 'long', year: 'numeric' } as const;
  if (view === 'Month') return formatCalendarDay(day, month);
  if (view === 'Day') return formatCalendarDay(day, { ...month, weekday: 'short', day: 'numeric' });
  const range = calendarRange(day, view);
  const start = formatCalendarDay(range.from, { day: 'numeric', month: 'short' });
  const end = formatCalendarDay(range.days.at(-1)!, { day: 'numeric', month: 'short', year: 'numeric' });
  return start + ' – ' + end;
}
