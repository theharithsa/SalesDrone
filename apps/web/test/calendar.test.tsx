import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import CalendarPage from '../src/features/CalendarPage';
import { calendarRange, moveCalendarDay } from '../src/lib/calendar-dates';
import type { Task } from '../src/lib/types';

vi.mock('../src/lib/api', () => ({ api:vi.fn(), downloadFileBytes: vi.fn() }));
vi.mock('../src/lib/firebase', () => ({ preproductionBuild:false }));

const task: Task = {
  id: 'fixture-task', leadId: 'fixture-lead', title: 'Review the synthetic brief',
  dueAt: '2026-11-01T05:30:00.000Z', timezone: 'America/New_York',
  state: 'Pending', version: 4, canManage: true,
  responsible: { name: 'Sample member' },
};

beforeEach(() => {
  vi.setSystemTime(new Date('2026-11-01T06:00:00.000Z'));
  vi.stubGlobal('innerWidth', 390);
  vi.stubGlobal('matchMedia', vi.fn(() => ({
    matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn(),
  })));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('Calendar workspace', () => {
  it('preserves the selected day and task status across view changes', async () => {
    const request = vi.fn(async (_path: string) => ({ items: [task], nextCursor: null }));
    const onTask = vi.fn();
    render(<CalendarPage request={request} timezone="America/New_York" refreshKey={0} onTask={onTask} demo={false}/>);
    const views = within(screen.getByRole('group', { name: 'Calendar view' }));
    expect(views.getByRole('button', { name: 'Day' })).toHaveAttribute('aria-pressed', 'true');
    const event = await screen.findByRole('button', { name: /Review the synthetic brief/ });
    expect(event).toHaveTextContent('01:30');
    fireEvent.click(event);
    expect(onTask).toHaveBeenCalledWith(task, event);
    expect(request.mock.calls[0]?.[0]).toContain('dueFrom=2026-11-01&dueUntil=2026-11-02');
    fireEvent.change(screen.getByLabelText('Task status'), { target: { value: 'Completed' } });
    fireEvent.click(views.getByRole('button', { name: 'Month' }));
    const month = screen.getByRole('group', { name: 'Month dates' });
    expect(within(month).getAllByRole('button')).toHaveLength(42);
    expect(within(month).getByRole('button', { name: /Sunday, 1 November 2026/ })).toHaveAttribute('aria-pressed', 'true');
    await waitFor(() => expect(request.mock.lastCall?.[0]).toContain('state=Completed'));
    fireEvent.click(views.getByRole('button', { name: 'Agenda' }));
    await waitFor(() => expect(request.mock.lastCall?.[0]).toContain('dueFrom=2026-11-01&dueUntil=2026-11-08'));
  });

  it('continues through sparse task pages and keeps a single rendered event per task', async () => {
    const request = vi.fn()
      .mockResolvedValueOnce({ items: [], nextCursor: 'sparse' })
      .mockResolvedValueOnce({ items: [task], nextCursor: 'more' })
      .mockResolvedValueOnce({ items: [task], nextCursor: null });
    render(<CalendarPage request={request} timezone="America/New_York" refreshKey={0} onTask={vi.fn()} demo/>);
    expect(await screen.findByText(/No visible tasks in this page/)).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Load more tasks' }));
    await screen.findByRole('button', { name: /Review the synthetic brief/ });
    fireEvent.click(await screen.findByRole('button', { name: 'Load more tasks' }));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Load more tasks' })).toBeNull());
    expect(screen.getAllByRole('button', { name: /Review the synthetic brief/ })).toHaveLength(1);
    expect(request.mock.calls[1][0]).toContain('cursor=sparse');
    expect(screen.getByRole('button', { name: 'Download .ics' })).toBeDisabled();
  });
});

it('moves calendar days across year, leap-month and week boundaries', () => {
  expect(moveCalendarDay('2024-01-31', 'Month', 1)).toBe('2024-02-29');
  expect(moveCalendarDay('2026-12-31', 'Day', 1)).toBe('2027-01-01');
  expect(calendarRange('2026-11-01', 'Week').from).toBe('2026-10-26');
});

it('copies a new link only on request, forgets it on close and confirms revocation', async () => {
  const { api } = await import('../src/lib/api');
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator,'clipboard',{ configurable:true, value:{writeText} });
  const initial = { enabled:true, active:false, version:0 };
  const active = { enabled:true, active:true, version:1 };
  const url = 'https://example.invalid/synthetic-only';
  vi.mocked(api).mockResolvedValueOnce(initial).mockResolvedValueOnce({...active,url})
    .mockResolvedValueOnce(active).mockResolvedValueOnce({...initial,version:2});
  render(<CalendarPage request={async()=>({items:[],nextCursor:null})} timezone="UTC" refreshKey={0} onTask={vi.fn()} demo={false}/>);
  const press = async (name:string) => fireEvent.click(await screen.findByRole('button',{name}));
  await press('Subscribe');
  await press('Create private link');
  await screen.findByRole('button',{name:'Copy private link'});
  expect(document.body.innerHTML).not.toContain(url);
  expect(writeText).not.toHaveBeenCalled();
  await press('Copy private link');
  expect(writeText).toHaveBeenCalledWith(url);
  fireEvent.click(screen.getByText('Close'));
  await press('Subscribe');
  await press('Revoke');
  expect(screen.queryByText('Copy private link')).toBeNull();
  await press('Confirm revocation');
  await screen.findByText('Your link has been revoked.');
  expect(api).toHaveBeenLastCalledWith('/calendar/subscription','POST',{action:'revoke',expectedVersion:1},expect.any(String));
  Reflect.deleteProperty(navigator,'clipboard');
});

it('shows Subscribe in production but cannot issue a link while paused', async () => {
  const { api } = await import('../src/lib/api');
  vi.mocked(api).mockClear().mockResolvedValueOnce({enabled:false,active:false,version:0});
  render(<CalendarPage request={async()=>({items:[],nextCursor:null})} timezone="UTC" refreshKey={0} onTask={vi.fn()} demo={false}/>);
  const trigger = await screen.findByRole('button',{name:'Subscribe'});
  expect(api).not.toHaveBeenCalled();
  fireEvent.click(trigger);
  await screen.findByText('Subscriptions are paused.');
  expect(api).toHaveBeenCalledTimes(1);
  expect(api).toHaveBeenCalledWith('/calendar/subscription','GET',undefined,undefined,expect.any(AbortSignal));
  expect(screen.queryByRole('button',{name:/Create private link|Replace link|Copy private link/})).toBeNull();
});
