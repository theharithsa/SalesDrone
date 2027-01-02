import { expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CompaniesPage from '../src/features/CompaniesPage';

const company = {
  key: 'studio', name: 'Studio', leadCount: 30, openTaskCount: 5, contactName: 'Alex',
  lastContactAt: '2026-10-01T08:00:00.000Z', assignedToUid: 'one', multipleOwners: false,
  hasMoreLeads: true,
};
const props = {
  refreshKey: 0, timezone: 'Asia/Kolkata', hidden: false, hiddenFields: [],
  assignees: [{id: 'one', name: 'Priya', active: true}], onLeads: vi.fn(), onAdd: vi.fn(),
};

it('completes a split company exactly once after retry and keeps the original display name for actions', async () => {
  const user = userEvent.setup();
  const request = vi.fn().mockResolvedValueOnce({ items: [Object.freeze(company)], nextCursor: 'next' })
    .mockRejectedValueOnce(new Error('Please retry'))
    .mockResolvedValueOnce({ items: [{ ...company, name: 'STUDIO', leadCount: 3, openTaskCount: 2,
      lastContactAt: '2026-11-02T08:00:00.000Z', contactName: 'Maya', assignedToUid: 'two', hasMoreLeads: false }], nextCursor: null });
  render(<CompaniesPage {...props} request={request}/>);
  expect(await screen.findByText('≥ 30')).toBeTruthy();
  expect(screen.queryByText('Alex')).toBeNull();
  expect(request).toHaveBeenCalledWith('/companies?view=summary');
  await user.click(screen.getByText('Load more leads'));
  expect(await screen.findByText('Please retry')).toBeTruthy();
  await user.click(screen.getByText('Load more leads'));
  expect(request).toHaveBeenLastCalledWith('/companies?view=summary&cursor=next');
  const row = within((await screen.findByText('Maya')).closest('tr')!);
  for (const value of ['33','7','Mixed owners']) expect(row.getByText(value)).toBeTruthy();
  expect(screen.queryByText('Load more leads')).toBeNull();
  await user.click(row.getByText('Studio'));
  await user.click(row.getByText('Add lead'));
  expect(props.onLeads).toHaveBeenCalledWith('Studio');
  expect(props.onAdd).toHaveBeenCalledWith('Studio');
});

it('respects hidden fields and create access without requesting the hidden directory', async () => {
  const request = vi.fn().mockResolvedValue({items:[{...company, hasMoreLeads:false}], nextCursor:null});
  const view = render(<CompaniesPage {...props} hidden request={request}/>);
  expect(request).not.toHaveBeenCalled();
  view.rerender(<CompaniesPage {...props} hiddenFields={['name','lastContactAt','assignedToUid']} onAdd={undefined} request={request}/>);
  expect(await screen.findByText('Studio')).toBeTruthy();
  for (const label of ['Alex','Contact','Add lead','Priya','Owner','Last call']) expect(screen.queryByText(label)).toBeNull();
});
