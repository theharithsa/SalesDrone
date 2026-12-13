import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { LeadAvatar, LeadAvatarEditor } from '../src/components/LeadAvatar';
import { avatarCatalog, avatarForLead } from '../src/lib/lead-avatars';
import { commitLeadAvatar } from '../src/lib/lead-avatar-mutation';
import type { Lead } from '../src/lib/types';

test('the exact bundled catalog and UTF-16 defaults match the shared contract', () => {
  const hash = createHash('sha256').update(readFileSync('apps/web/src/assets/lead-avatars/catalog.json')).digest('hex');
  expect(hash).toBe('65e4ac886c0eb960c3e00bd7c73240a55a5585d3c4a24872ac0ac76e3b21c4b3');
  expect(avatarCatalog.map(x => x.id)).toEqual(Array.from({ length: 25 }, (_, i) => 'sd-' + String(i + 1).padStart(2, '0')));
  for (const [input, avatarId] of [['anika', 'sd-17'], ['ravi', 'sd-05'],
    ['polygenelubricants', 'sd-03'], ['ड्रोन', 'sd-18'], ['🌿A', 'sd-13']]) {
    expect(avatarForLead(input)?.id).toBe(avatarId);
    expect(avatarForLead(input, 'unknown')?.id).toBe(avatarId);
  }
  expect(avatarForLead(' anika ')?.id).not.toBe(avatarForLead('anika')?.id);
  expect(avatarForLead('   ', 'sd-01')).toBeNull();
});

test('legacy detail hides the pencil and displays a bundled decorative preview', () => {
  const { container, rerender } = render(<LeadAvatarEditor lead={{ id: 'anika', version: 7 }}
    editable onSave={vi.fn()} />);
  expect(screen.queryByRole('button', { name: 'Edit lead avatar' })).toBeNull();
  const image = container.querySelector('img');
  expect(image?.getAttribute('alt')).toBe('');
  expect(image?.getAttribute('src')).toMatch(/^data:image\/webp/);
  expect(image?.getAttribute('referrerpolicy')).toBe('no-referrer');
  rerender(<LeadAvatar leadId="" avatarId="sd-04" />);
  expect(container.querySelector('img')).toBeNull();
});

test('the picker retains the saved avatar until a confirmed versioned update', async () => {
  let finish!: (value: 'confirmed') => void;
  const onSave = vi.fn(() => new Promise<'confirmed'>(resolve => { finish = resolve; }));
  render(<LeadAvatarEditor lead={{ id: 'anika', version: 7, avatarId: null }} editable onSave={onSave} />);
  const trigger = screen.getByRole('button', { name: 'Edit lead avatar' });
  fireEvent.click(trigger);
  expect(screen.getAllByRole('radio')).toHaveLength(25);
  fireEvent.click(screen.getByRole('radio', { name: 'Gold tie' }));
  fireEvent.click(screen.getByRole('button', { name: 'Save avatar' }));
  expect(onSave).toHaveBeenCalledWith({ avatarId: 'sd-04', expectedVersion: 7, key: expect.any(String) });
  expect(screen.getByRole('dialog')).toBeTruthy();
  finish('confirmed');
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  await waitFor(() => expect(document.activeElement).toBe(trigger));
});

const change = { avatarId: 'sd-04', expectedVersion: 7, key: 'd2627bb6-bfef-43c2-8b55-639e25ace889' };
const old = { id: 'anika', avatarId: null, version: 7 } as Lead;
const confirmed = { ...old, avatarId: change.avatarId, version: 8 };
test('lost replies reconcile against fresh detail before a retry with the same UUID', async () => {
  const request = vi.fn().mockRejectedValueOnce(new TypeError('Disconnected'))
    .mockResolvedValueOnce(old).mockResolvedValueOnce(confirmed);
  expect(await commitLeadAvatar(request, old.id, change)).toEqual({ status: 'confirmed', lead: confirmed });
  expect(request.mock.calls.map(args => args[1])).toEqual(['PATCH', undefined, 'PATCH']);
  expect(request.mock.calls[0]).toEqual(request.mock.calls[2]);
  const committed = vi.fn().mockRejectedValueOnce(new TypeError('Disconnected')).mockResolvedValueOnce(confirmed);
  expect((await commitLeadAvatar(committed, old.id, change)).status).toBe('confirmed');
  expect(committed).toHaveBeenCalledTimes(2);
});
test('confirmed version conflicts refresh detail without repeating a stale write', async () => {
  const fresh = { ...old, avatarId: 'sd-06', version: 8 };
  const request = vi.fn().mockRejectedValueOnce(Object.assign(Error('Stale'), { status: 409, code: 'STALE_VERSION' }))
    .mockResolvedValueOnce(fresh);
  expect(await commitLeadAvatar(request, old.id, change)).toEqual({ status: 'conflict', lead: fresh });
  expect(request.mock.calls.map(args => args[1])).toEqual(['PATCH', undefined]);
});
