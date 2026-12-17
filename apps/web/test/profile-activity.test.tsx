import { expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import ProfileActivity from '../src/features/ProfileActivity';

it('reads the active profile and describes day counts with keyboard focus', async () => {
  const request = vi.fn(async () => ({
    timezone: 'Asia/Kolkata', currentStreak: 1, bestStreak: 2,
    days: [{ date:'2026-12-14', count:0 }, { date:'2026-12-15', count:2 }],
  }));
  render(<ProfileActivity request={request} demo={false} timezone="Asia/Kolkata"/>);
  const today = await screen.findByRole('button', { name: /15 December 2026.*2 actions/ });
  expect(today).toHaveAttribute('tabindex', '0');
  expect(request).toHaveBeenCalledOnce();
  expect(request.mock.lastCall).toEqual(['/me/activity', 'GET', undefined, undefined, expect.any(AbortSignal)]);
  fireEvent.keyDown(today, { key:'ArrowUp' });
  expect(await screen.findByRole('button', { name: /14 December 2026.*0 actions/ })).toHaveFocus();
});

it('does not request private profile counts in the demo', () => {
  const request = vi.fn();
  render(<ProfileActivity request={request} demo timezone="UTC"/>);
  expect(screen.getByRole('table', { name: 'Activity on each day over 13 weeks' })).toBeVisible();
  expect(request).not.toHaveBeenCalled();
});
