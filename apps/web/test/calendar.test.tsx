import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import CalendarPage from '../src/features/CalendarPage';
import { calendarRange, moveCalendarDay } from '../src/lib/calendar-dates';
import type { Task } from '../src/lib/types';

vi.mock('../src/lib/api', () => ({ downloadFileBytes: vi.fn() }));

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
