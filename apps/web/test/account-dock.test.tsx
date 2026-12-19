import { expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AccountDock from '../src/components/AccountDock';

function setup() {
  const action = vi.fn();
  render(<>
    <AccountDock compact={false} profile="Demo">
      <button onClick={action}>Reminder</button>
      <button disabled>Unavailable</button>
      <a href="#help">Documentation</a>
      <button>Sign out</button>
    </AccountDock>
    <button onClick={action}>Workspace</button>
  </>);
  // jsdom has no layout. Give the test actions a visible box like the browser fixture.
  const trigger = screen.getByRole('button', { name: 'Account and settings' });
  const boxes = vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue(
    [new DOMRect(0, 0, 100, 32)] as unknown as DOMRectList,
  );
  return { trigger, action, boxes, user: userEvent.setup() };
}

it('keeps account navigation non-modal, skips unavailable actions and restores profile focus', async () => {
  const { trigger, user, boxes } = setup();
  try {
    await user.tab();
    await user.keyboard('{Enter}');
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByText('Reminder')).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByText('Documentation')).toHaveFocus();
    await user.keyboard('{End}');
    expect(screen.getByText('Sign out')).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByText('Reminder')).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(trigger).toHaveFocus();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  } finally { boxes.mockRestore(); }
});

it('accepts the first outside click and dismisses after an action or tabbing away', async () => {
  const { trigger, action, boxes, user } = setup();
  try {
    await user.click(trigger);
    await user.click(screen.getByText('Workspace'));
    expect(action).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('group')).toBeNull();
    await user.click(trigger);
    await user.click(screen.getByText('Reminder'));
    expect(action).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('group')).toBeNull();
    await user.click(trigger);
    await user.keyboard('{End}{Tab}');
    expect(screen.getByText('Workspace')).toHaveFocus();
    expect(screen.queryByRole('group')).toBeNull();
  } finally { boxes.mockRestore(); }
});
