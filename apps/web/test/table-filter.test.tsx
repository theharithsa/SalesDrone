import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LeadFilters, { emptyFilters } from '../src/components/LeadFilters';
import { defaultFieldOptions } from '../src/lib/field-options';
import TableFilter, { choices } from '../src/components/TableFilter';

function setup(applied = emptyFilters, config = defaultFieldOptions) {
  const user = userEvent.setup(),
    apply = vi.fn();
  render(
    <LeadFilters
      config={config}
      sources={['Website', 'Referral']}
      applied={applied}
      onApply={apply}
    />,
  );
  const input = screen.getByRole('combobox');
  const choose = async (...labels: string[]) => {
    for (const name of labels) await user.click(screen.getByRole('option', { name }));
  };
  return { user, input, apply, choose };
}

describe('Guided table filtering', () => {
  it('combines a keyboard selection, a second condition and global search in one request', async () => {
    const { user, input, apply, choose } = setup();
    await user.click(input);
    expect(screen.queryByRole('option', { name: 'Assigned to' })).toBeNull();
    await user.keyboard('{ArrowDown}{Enter}={ArrowDown}{Enter}work{ArrowDown}{Enter}');
    await choose('Enquiry source', 'Equals', 'Referral');
    await user.keyboard('sample order');
    expect(apply).not.toHaveBeenCalled();
    await user.keyboard('{Enter}');
    expect(apply).toHaveBeenCalledExactlyOnceWith({
      ...emptyFilters,
      stage: 'Working',
      source: 'Referral',
      search: 'sample order',
    });
  });
  it('edits in place and cancels back to applied values, preserving search and source', async () => {
    const { user, input, apply, choose } = setup({
      ...emptyFilters,
      stage: 'Working',
      search: 'invoice',
      source: 'Website',
    });
    await user.click(screen.getByRole('button', { name: 'Edit Sales stage = Working' }));
    await choose('Qualified');
    await user.keyboard('{Escape}');
    expect(input).toHaveAttribute('aria-expanded', 'false');
    expect(apply).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Remove Sales stage = Working' }));
    expect(apply).toHaveBeenCalledExactlyOnceWith({
      ...emptyFilters,
      search: 'invoice',
      source: 'Website',
    });
  });
  it('clears all applied conditions together and masks the editor', async () => {
    const { user, input, apply } = setup({ ...emptyFilters, stage: 'New', source: 'Website' });
    expect(input.closest('[data-dtrum-mask][data-dt-mask]')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Clear all filters' }));
    expect(apply).toHaveBeenCalledExactlyOnceWith(emptyFilters);
  });
  it('uses current field labels and dropdown values and omits hidden and retired fields', async () => {
    const item = {
      type: 'multiSelect' as const,
      label: 'Products',
      id: 'cf_products',
      options: ['Small', 'Large'],
      required: false,
      deleted: false,
    };
    const { user, input, apply, choose } = setup(emptyFilters, {
      ...defaultFieldOptions,
      labels: { stage: 'Pipeline' },
      hiddenFields: ['location'],
      customFields: [item, { ...item, label: 'Retired', id: 'cf_old', deleted: true }],
    });
    await user.click(input);
    expect(screen.getByRole('option', { name: 'Pipeline' })).toBeVisible();
    expect(screen.queryByRole('option', { name: /City|Retired/ })).toBeNull();
    await choose('Products', 'Exact match', 'Large', 'Email', 'Is empty');
    await user.keyboard('{Enter}');
    expect(apply).toHaveBeenCalledExactlyOnceWith({
      ...emptyFilters,
      filters: [
        { field: 'cf_products', op: 'exact', value: 'Large' },
        { field: 'email', op: 'empty', value: '' },
      ],
    });
  });
  it('never submits a malformed comparison date and supports a date range', async () => {
    const { user, input, apply, choose } = setup();
    await user.click(input);
    await choose('Enquiry date', 'Before');
    await user.keyboard('2026-02-30{Enter}');
    expect(screen.getByRole('status')).toHaveTextContent('valid date');
    expect(apply).not.toHaveBeenCalled();
    await user.clear(input);
    await user.keyboard('2026-03-01');
    await choose('Use “2026-03-01”', 'Enquiry date', 'After');
    await user.keyboard('2026-01-31{Enter}');
    expect(apply).toHaveBeenCalledExactlyOnceWith({
      ...emptyFilters,
      filters: [
        { field: 'enquiryDate', op: 'before', value: '2026-03-01' },
        { field: 'enquiryDate', op: 'after', value: '2026-01-31' },
      ],
    });
  });
  it('keeps company name prefix semantics when typing directly', async () => {
    const user = userEvent.setup(),
      apply = vi.fn();
    render(
      <TableFilter
        label="Company name"
        placeholder="Prefix"
        quickField="company"
        fields={[{ id: 'company', label: 'Company name', operators: ['startsWith'], unique: true }]}
        applied={[]}
        onApply={apply}
      />,
    );
    await user.type(screen.getByRole('combobox'), 'North{Enter}');
    expect(apply).toHaveBeenCalledExactlyOnceWith([
      { field: 'company', op: 'startsWith', value: 'North' },
    ]);
  });
  it('only submits supported statuses for the single-choice task list', async () => {
    const user = userEvent.setup(),
      apply = vi.fn();
    render(
      <TableFilter
        label="Task status"
        placeholder="Change status"
        requiredChoice
        fields={[
          {
            id: 'state',
            label: 'Status',
            operators: ['equals'],
            unique: true,
            restricted: true,
            choices: choices(['Pending', 'Completed', 'Cancelled']),
          },
        ]}
        applied={[{ field: 'state', op: 'equals', value: 'Pending' }]}
        onApply={apply}
      />,
    );
    await user.type(screen.getByRole('combobox'), 'invented{Enter}');
    expect(apply).not.toHaveBeenCalled();
    await user.keyboard('{Escape}');
    await user.click(screen.getByRole('button', { name: 'Edit Status = Pending' }));
    await user.click(screen.getByRole('option', { name: 'Completed' }));
    expect(apply).toHaveBeenCalledExactlyOnceWith([
      { field: 'state', op: 'equals', value: 'Completed' },
    ]);
  });
});
