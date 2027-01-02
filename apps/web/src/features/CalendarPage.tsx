import { useEffect, useMemo, useRef, useState, type CSSProperties, type TouchEvent } from 'react';
import { ChevronLeft, ChevronRight, Download, Plus } from 'lucide-react';
import WorkspacePageHeader from '../components/WorkspacePageHeader';
import { WorkspaceDateField } from '../components/WorkspaceDateField';
import { ErrorMessage, Loading, Modal } from '../components/UI';
import { downloadFileBytes, type ApiClient } from '../lib/api';
import {
  calendarHeading, calendarRange, calendarViews,
  dayInTimezone, formatCalendarDay, moveCalendarDay, type CalendarView,
} from '../lib/calendar-dates';
import type { Task } from '../lib/types';
import { CalendarSubscription } from './CalendarSubscription';
import './calendar-page.css';

type TaskPage = { items: Task[]; nextCursor: string | null };
type Status = 'Pending' | 'Completed' | 'Cancelled';
type Event = { task: Task; minute: number; time: string; overdue: boolean };
type PageState = { key: string; items: Task[]; cursor: string | null; error?: string };
const hours = Array.from({ length: 24 }, (_, hour) => hour);
const shortDay = (day: string) => formatCalendarDay(day, { weekday: 'short' });
const dateLabel = (day: string) => formatCalendarDay(day, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const order = (a: Task, b: Task) => Date.parse(a.dueAt) - Date.parse(b.dueAt) || a.id.localeCompare(b.id);

function EventButton({ event, onTask }: { event: Event; onTask: (task: Task, trigger: HTMLButtonElement) => void }) {
  const { task, time, overdue } = event;
  return <button type="button" className="calendar-event" onClick={event => onTask(task, event.currentTarget)}>
    <time dateTime={task.dueAt}>{time}</time>
    <strong>{task.title}</strong>
    {task.responsible?.name && <small>{task.responsible.name}</small>}
    {overdue && <small className="calendar-overdue">Overdue</small>}
  </button>;
}

function TimeGrid({ days, events, clock, selected, onDate, onTask }: {
  days: string[];
  events: ReadonlyMap<string, Event[]>;
  clock: { day: string; minute: number };
  selected: string;
  onDate: (day: string) => void;
  onTask: (task: Task, trigger: HTMLButtonElement) => void;
}) {
  const content = useRef<HTMLDivElement>(null);
  const firstDay = days[0];
  const available = days.flatMap(day => (events.get(day) || []).map(event => event.minute));
  const initialMinute = available.length ? Math.min(...available) : days.includes(clock.day) ? clock.minute : 480;
  const firstHour = Math.floor(initialMinute / 60);
  useEffect(() => {
    const panel = content.current;
    const row = panel?.querySelector<HTMLElement>('[data-hour="' + Math.max(0, firstHour - 1) + '"]');
    if (panel && row) panel.scrollTop = row.offsetTop - (panel.querySelector('.calendar-clock-header')?.clientHeight || 0);
  }, [firstDay, firstHour]);
  const label = days.length === 1 ? dateLabel(firstDay) + ' timeline' : 'Weekly timeline';
  // Empty timelines still need a keyboard scroll target in Safari.
  return <div className="calendar-clock" ref={content} style={{ '--calendar-days': days.length } as CSSProperties} role="region" aria-label={label} tabIndex={0}>
    {days.length > 1 && <div className="calendar-hour calendar-clock-header">
      <span aria-hidden="true">Time</span>
      {days.map(day => <button key={day} type="button" aria-label={dateLabel(day)}
        aria-pressed={day === selected} aria-current={day === clock.day ? 'date' : undefined}
        onClick={() => onDate(day)}>{shortDay(day)} {Number(day.slice(-2))}</button>)}
    </div>}
    {hours.map(hour => <div className="calendar-hour" key={hour} data-hour={hour}>
      <span className="calendar-hour-label">{String(hour).padStart(2, '0')}:00</span>
      {days.map(day => {
        const current = clock.day === day && Math.floor(clock.minute / 60) === hour;
        const inHour = (events.get(day) || []).filter(event => Math.floor(event.minute / 60) === hour);
        const times = new Map<number, Event[]>();
        for (const event of inHour) {
          const group = times.get(event.minute) || [];
          group.push(event);
          times.set(event.minute, group);
        }
        return <div key={day} className="calendar-hour-cell"
          style={inHour.length ? { paddingBlockStart: (inHour[0].minute % 60) + 3 } : undefined}>
          {current && <span className="calendar-now" style={{ top: clock.minute % 60 }}>
            <span className="sr-only">Current time</span>
          </span>}
          {[...times.entries()].map(([minute, group]) => group.length === 1 ?
            <EventButton key={minute} event={group[0]} onTask={onTask}/> :
            <details className="calendar-events-group" key={minute}>
              <summary>{group[0].time} · {group.length} tasks</summary>
              {group.map(event => <EventButton key={event.task.id} event={event} onTask={onTask}/>)}
            </details>)}
        </div>;
      })}
    </div>)}
  </div>;
}

export default function CalendarPage({ request, timezone, refreshKey, onTask, onAddReminder, demo }: {
  request: ApiClient<TaskPage>;
  timezone: string;
  refreshKey: number;
  onAddReminder?: () => void;
  onTask: (task: Task, trigger: HTMLButtonElement) => void;
  demo: boolean;
}) {
  const [view, setView] = useState<CalendarView>(() => window.innerWidth < 600 ? 'Day' : 'Week');
  const [day, setDay] = useState(() => dayInTimezone(Date.now(), timezone));
  const [now, setNow] = useState(Date.now);
  const [wide, setWide] = useState(() => matchMedia('(min-width: 1030px)').matches);
  const [status, setStatus] = useState<Status>('Pending');
  const [result, setResult] = useState<PageState>();
  const [attempt, setAttempt] = useState(0);
  const [jump, setJump] = useState(false);
  const [moreKey, setMoreKey] = useState<string | null>(null);
  const [download, setDownload] = useState<string>();
  const jumpFocus = useRef<HTMLButtonElement>(null);
  const downloadRequest = useRef<AbortController>(null);
  const pageRequest = useRef<AbortController>(null);
  const swipe = useRef<{ x: number; y: number }>(null);
  const { from, until, days } = calendarRange(day, view);
  const query = new URLSearchParams({ view: 'accessible', state: status, dueFrom: from, dueUntil: until, dueTimezone: timezone, limit: '50' }).toString();
  const key = query + ':' + refreshKey + ':' + attempt;
  const page = result?.key === key ? result : null;
  const more = moreKey === key;
  const today = dayInTimezone(now, timezone);
  const weekdayDays = calendarRange(day, 'Week').days;
  const time = useMemo(() => new Intl.DateTimeFormat('en-GB', { timeZone: timezone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }), [timezone]);
  const clock = time.format(now).split(':').map(Number);
  const items = page?.items;
  const events = useMemo(() => {
    const byDay = new Map<string, Event[]>();
    for (const task of [...(items || [])].sort(order)) {
      const instant = Date.parse(task.dueAt);
      if (!Number.isFinite(instant)) continue;
      const date = dayInTimezone(instant, timezone);
      if (date < from || date >= until) continue;
      const formatted = time.format(instant);
      const [hour, minute] = formatted.split(':').map(Number);
      const group = byDay.get(date) || [];
      group.push({ task, minute: hour * 60 + minute, time: formatted, overdue: task.state === 'Pending' && instant < now });
      byDay.set(date, group);
    }
    return byDay;
  }, [items, from, until, now, time, timezone]);

  useEffect(() => {
    const media = matchMedia('(min-width: 1030px)');
    const change = () => setWide(media.matches);
    media.addEventListener('change', change);
    const clockTimer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => { media.removeEventListener('change', change); clearInterval(clockTimer); };
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    request('/tasks?' + query, 'GET', undefined, undefined, controller.signal).then(value => {
      if (!controller.signal.aborted) setResult({ key, items: value.items, cursor: value.nextCursor });
    }, (error: Error) => {
      if (!controller.signal.aborted) setResult({ key, items: [], cursor: null, error: error.message });
    });
    return () => {
      controller.abort();
      pageRequest.current?.abort();
      pageRequest.current = null;
    };
  }, [key, query, request]);
  useEffect(() => () => downloadRequest.current?.abort(), []);

  async function moreTasks() {
    if (!page?.cursor || pageRequest.current) return;
    const controller = new AbortController();
    pageRequest.current = controller;
    setMoreKey(key);
    try {
      const value = await request('/tasks?' + query + '&cursor=' + encodeURIComponent(page.cursor), 'GET', undefined, undefined, controller.signal);
      if (controller.signal.aborted) return;
      const relevant = new Map([...page.items, ...value.items].map(task => [task.id, task]));
      setResult({ key, items: [...relevant.values()], cursor: value.nextCursor });
    } catch (error) {
      if (!controller.signal.aborted) setResult({ ...page, error: (error as Error).message });
    } finally {
      setMoreKey(value => value === key ? null : value);
      if (pageRequest.current === controller) pageRequest.current = null;
    }
  }

  async function saveSnapshot() {
    if (demo || downloadRequest.current) return;
    const controller = new AbortController();
    downloadRequest.current = controller;
    setDownload('Preparing calendar…');
    try {
      const blob = await downloadFileBytes('/calendar/snapshot', controller.signal);
      if (controller.signal.aborted) return;
      if (!blob.size) {
        setDownload('There are no upcoming pending tasks to download.');
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'salesdrone-tasks.ics';
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
      setDownload('Calendar snapshot downloaded.');
    } catch (error) {
      if (!controller.signal.aborted) setDownload((error as Error).message);
    } finally {
      downloadRequest.current = null;
    }
  }

  function finishSwipe(event: TouchEvent) {
    const start = swipe.current;
    swipe.current = null;
    if (!start || event.changedTouches.length !== 1) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - start.x;
    if (Math.abs(dx) >= 64 && Math.abs(dx) > 1.5 * Math.abs(touch.clientY - start.y))
      setDay(moveCalendarDay(day, view, dx < 0 ? 1 : -1));
  }

  function dayButtons(values: string[], month = false) {
    return <div className={'calendar-dates' + (month ? ' calendar-month' : '')} role="group" aria-label={month ? 'Month dates' : 'Week dates'}>
      {values.map(date => {
        const count = events.get(date)?.length || 0;
        return <button key={date} type="button" onClick={() => setDay(date)}
          aria-pressed={date === day} aria-current={date === today ? 'date' : undefined}
          aria-label={dateLabel(date) + (count ? ', ' + count + ' tasks loaded' : '')}
          data-outside={month && date.slice(0, 7) !== day.slice(0, 7) || undefined}>
          {!month ? <small>{shortDay(date)}</small> : null}
          <span>{Number(date.slice(-2))}</span>
          {count > 0 ? <small className="calendar-day-count">{month ? count : '•'}</small> : null}
          {month && count > 0 && (
            <span className="month-tasks" aria-hidden="true" data-dt-mask="" data-dtrum-mask="">
              {events.get(date)?.slice(0, 2).map(({ task, overdue }) => (
                <span key={task.id} data-overdue={overdue || undefined}>{task.title}</span>
              ))}
              {count > 2 && <small>+{count - 2} more</small>}
            </span>
          )}
        </button>;
      })}
    </div>;
  }

  const dateTasks = events.get(day) || [];
  const fullWeek = view === 'Week' && wide;
  const marker = { day: today, minute: clock[0] * 60 + clock[1] };
  return <section className="page-body calendar-workspace" data-dt-mask>
    <WorkspacePageHeader title="Calendar"
      actions={<div className="calendar-links">
        {onAddReminder && <button type="button" className="button primary calendar-add" onClick={onAddReminder}>
          <Plus size={16} aria-hidden="true" /> Add reminder
        </button>}
        <CalendarSubscription demo={demo}/>
        <button type="button" className="button calendar-snapshot" onClick={() => void saveSnapshot()}
        disabled={demo || download === 'Preparing calendar…'}
        aria-label="Download .ics" title={demo ? 'Sign in to download your calendar' : 'Download calendar snapshot'}>
        <Download size={17}/> <span>Download .ics</span>
      </button></div>}/>
    <div role="status" className="calendar-download-status">{download}</div>
    <article className="panel calendar-panel">
      <div className="calendar-toolbar">
        <div className="calendar-toolbar-dates" role="group" aria-label="Calendar date navigation">
          <button type="button" className="icon-button" aria-label="Previous period" onClick={() => setDay(moveCalendarDay(day, view, -1))}><ChevronLeft size={20}/></button>
          <button type="button" className="button" onClick={() => setDay(today)}>Today</button>
          <button type="button" className="icon-button" aria-label="Next period" onClick={() => setDay(moveCalendarDay(day, view, 1))}><ChevronRight size={20}/></button>
          <button type="button" className="text-button" ref={jumpFocus} onClick={() => setJump(true)}>Jump to date</button>
        </div>
        <label className="calendar-status field-control"><span>Task status</span>
          <select value={status} onChange={event => setStatus(event.target.value as Status)}>
            <option>Pending</option><option>Completed</option><option>Cancelled</option>
          </select>
        </label>
        <div className="stage-tabs calendar-view-buttons" role="group" aria-label="Calendar view">
          {calendarViews.map(mode => <button key={mode} type="button" aria-pressed={mode === view} onClick={() => setView(mode)}>{mode}</button>)}
        </div>
      </div>
      <div className="calendar-period">
        <h2 aria-live="polite"><span key={calendarHeading(day, view)}>{calendarHeading(day, view)}</span></h2>
        <p>{timezone.replaceAll('_', ' ')}</p>
      </div>
      <div className="calendar-content" onTouchStart={event => {
        swipe.current = event.touches.length === 1 ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null;
      }} onTouchEnd={finishSwipe} onTouchCancel={() => { swipe.current = null; }}>
        {(view === 'Day' || (view === 'Week' && !fullWeek)) && dayButtons(weekdayDays)}
        {view === 'Month' && <>
          <div className="calendar-weekdays" aria-hidden="true">{weekdayDays.map(date => <span key={date}>{shortDay(date)}</span>)}</div>
          {dayButtons(days, true)}
        </>}
        {page?.error && <div className="calendar-notice"><ErrorMessage error={page.error}/>
          <button type="button" className="button" onClick={() => setAttempt(value => value + 1)}>Try again</button></div>}
        {!page && <Loading label="Loading calendar…"/>}
        {page && !page.error && !page.items.length && <p className="calendar-notice">
          {page.cursor ? 'No visible tasks in this page. Load more to continue.' : 'No tasks in this period.'}
        </p>}
        {page && (!page.error || page.items.length > 0) && (view === 'Day' || view === 'Week') && <TimeGrid
          days={fullWeek ? days : [day]} events={events} clock={marker} selected={day} onDate={setDay} onTask={onTask}/>}
        {page && view === 'Month' && <div className="calendar-day-list">
          <div><h3>{dateLabel(day)}</h3><button className="text-button" type="button" onClick={() => setView('Day')}>Open Day</button></div>
          {dateTasks.length ? dateTasks.map(event => <EventButton key={event.task.id} event={event} onTask={onTask}/>) :
            <p className="field-hint">No tasks loaded for this day.</p>}
        </div>}
        {view === 'Agenda' && page && [...events.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, entries]) =>
          <div className="calendar-day-list" key={date}><h3>{dateLabel(date)}</h3>
            {entries.map(event => <EventButton key={event.task.id} event={event} onTask={onTask}/>)}
          </div>)}
      </div>
      {page?.cursor && <div className="calendar-more">
        <button type="button" className="button" disabled={more} onClick={() => void moreTasks()}>{more ? 'Loading…' : 'Load more tasks'}</button>
      </div>}
    </article>
    <Modal title="Jump to date" returnFocusRef={jumpFocus} open={jump} onClose={() => setJump(false)}>
      <WorkspaceDateField label="Calendar date" value={day} onValueChange={value => { if (value) setDay(value); }} required/>
      <div className="form-footer"><button type="button" className="button primary" onClick={() => setJump(false)}>Done</button></div>
    </Modal>
  </section>;
}
