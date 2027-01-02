import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import type { ApiClient } from '../lib/api';
import { addCalendarDays, calendarWeek, dayInTimezone, formatCalendarDay } from '../lib/calendar-dates';
import { ErrorMessage, Loading } from '../components/UI';
import './profile-activity.css';

type Day = { date: string; count: number };
type Activity = { timezone: string; currentStreak: number; bestStreak: number; days: Day[] };
const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const weeks = Array.from({ length: 13 }, (_, index) => index);
const describeDay = (day: Day) => formatCalendarDay(day.date, {
  day: 'numeric', month: 'long', year: 'numeric',
}) + ' · ' + day.count + (day.count === 1 ? ' action' : ' actions');

function sampleActivity(timezone: string): Activity {
  const today = dayInTimezone(Date.now(), timezone);
  const from = addCalendarDays(calendarWeek(today), -84);
  const days = [];
  for (let date = from, i = 0; date <= today; date = addCalendarDays(date, 1), i++) {
    const recent = date >= addCalendarDays(today, -3);
    const previousStreak = i >= 28 && i < 36;
    const occasional = i % 5 === 1 && i !== 36 && date < addCalendarDays(today, -4);
    days.push({ date, count: recent || previousStreak || occasional ? (i % 4) + 1 : 0 });
  }
  return { timezone, currentStreak: 4, bestStreak: 8, days };
}

function ActivityGrid({ activity }: { activity: Activity }) {
  const { days } = activity;
  const [selected, setSelected] = useState(days.length - 1);
  const cells = useRef(new Map<number, HTMLButtonElement>());
  const date = days[selected] || days.at(-1);
  function moveFocus(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const offset: Record<string, number> = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 };
    const step = offset[event.key];
    if (!step) return;
    event.preventDefault();
    const next = Math.max(0, Math.min(days.length - 1, index + step));
    cells.current.get(next)?.focus();
  }

  return <>
    <div className="profile-streaks">
      <div><span>Current streak</span><strong>{activity.currentStreak} {activity.currentStreak === 1 ? 'day' : 'days'}</strong></div>
      <div><span>Personal best</span><strong>{activity.bestStreak} {activity.bestStreak === 1 ? 'day' : 'days'}</strong></div>
    </div>
    <table className="profile-activity-grid" aria-label="Activity on each day over 13 weeks">
      <thead><tr><th scope="col"><span className="sr-only">Day</span></th>
        {weeks.map(index => {
          const first = days[index * 7]?.date;
          const previous = days[(index - 1) * 7]?.date;
          return <th key={index} scope="col" className="profile-activity-month" aria-label={first ? 'Week of ' + formatCalendarDay(first, {day:'numeric', month:'short'}) : undefined}>
            {first && first.slice(0, 7) !== previous?.slice(0, 7) ? formatCalendarDay(first, { month:'short' }) : null}
          </th>;
        })}
      </tr></thead>
      <tbody>{weekdays.map((weekday, row) => <tr key={weekday}><th scope="row">{weekday}</th>
        {weeks.map(week => {
          const index = week * 7 + row;
          const day = days[index];
          return <td key={week}>
            {day && <button type="button" data-level={Math.min(day.count, 4)} tabIndex={index === selected ? 0 : -1}
              aria-pressed={index === selected} aria-label={describeDay(day)}
              ref={element => { if (element) cells.current.set(index, element); else cells.current.delete(index); }}
              onFocus={() => setSelected(index)} onClick={() => setSelected(index)} onKeyDown={event => moveFocus(event, index)}/>}
          </td>;
        })}
      </tr>)}</tbody>
    </table>
    <div className="profile-activity-footer">
      <output aria-live="polite">{date ? describeDay(date) : 'No recorded activity.'}</output>
      <div className="profile-activity-legend" aria-label="Day colors show fewer to more actions">
        <span>Less</span>{weeks.slice(0, 5).map(level => <i key={level} data-level={level} aria-hidden="true"/>)}<span>More</span>
      </div>
    </div>
    {activity.bestStreak === 0 && <p className="field-hint">Log a lead call or complete a shared task to start your streak.</p>}
  </>;
}

export default function ProfileActivity({ request, demo, timezone }: { request: ApiClient; demo: boolean; timezone: string }) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ attempt: number; activity?: Activity; error?: string }>();
  const ready = result?.attempt === attempt ? result : null;
  useEffect(() => {
    if (demo) return;
    const controller = new AbortController();
    request('/me/activity', 'GET', undefined, undefined, controller.signal).then(value => {
      if (!controller.signal.aborted) setResult({ attempt, activity: value as Activity });
    }, (error: Error) => {
      if (!controller.signal.aborted) setResult({ attempt, error: error.message });
    });
    return () => controller.abort();
  }, [attempt, demo, request]);
  const activity = demo ? sampleActivity(timezone) : ready?.activity;
  return <section className="panel profile-activity" data-dt-mask>
    <h3>Activity streak</h3>
    <p className="field-hint">Your last 13 weeks of logged lead calls and shared task completions.</p>
    {activity ? <ActivityGrid activity={activity}/> : ready?.error ? <>
      <ErrorMessage error={ready.error}/>
      <button type="button" className="button" onClick={() => setAttempt(value => value + 1)}>Try again</button>
    </> : <Loading label="Loading activity…"/>}
  </section>;
}
