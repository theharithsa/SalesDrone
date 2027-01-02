import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { LeadToolbar } from '../src/components/LeadPage';

it('keeps names for icon-only lead actions and routes each click once', () => {
  const actions = { onBack: vi.fn(), onEmail: vi.fn(), onEdit: vi.fn() };
  render(<LeadToolbar {...actions} />);
  for (const name of ['Back to leads', 'Send email', 'Edit lead']) {
    const action = screen.getByRole('button', { name });
    expect(action.getAttribute('title')).toBe(name);
    expect(action.querySelector('.lead-action-label')?.textContent).toBe(name);
    fireEvent.click(action);
  }
  for (const handler of Object.values(actions)) expect(handler).toHaveBeenCalledTimes(1);
});

it('keeps restricted email and editing actions out of the toolbar', () => {
  render(<LeadToolbar onBack={vi.fn()} />);
  expect(screen.queryByRole('button', { name: 'Send email' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Edit lead' })).toBeNull();
});
