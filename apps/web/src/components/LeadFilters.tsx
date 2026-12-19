import { useRef, useState } from 'react';
import { Filter } from 'lucide-react';
import { type Assignee } from '../lib/types';
import { Modal, ErrorMessage } from './UI';
import { type FieldOptions, labelFor } from '../lib/field-options';
import { type ColumnFilter, filterColumns } from '../lib/lead-fields';
import TableFilter, { choices, type FilterField } from './TableFilter';

export type LeadFilterValues = {
  search: string;
  stage: string;
  source: string;
  assignee: string;
  filters: ColumnFilter[];
};
type Props = {
  config: FieldOptions;
  sources: string[];
  applied: LeadFilterValues;
  onApply: (values: LeadFilterValues) => void;
  assignees?: Assignee[];
  assigneesLoading?: boolean;
  assigneesError?: string;
  mobile?: boolean;
};
export const emptyFilters: LeadFilterValues = {
  search: '',
  stage: '',
  source: '',
  assignee: '',
  filters: [],
};

function buildFields({ config, sources, assignees }: Props) {
  const fields: FilterField[] = [];
  const options: Record<string, string[]> = {
    ...config.values,
    source: sources,
    lastCallOutcome: config.values.outcome,
  };
  const add = (id: string, label: string, type: string, items: string[] = []) => {
    const exact =
      ['source', 'stage', 'company'].includes(id) || ['select', 'multiSelect'].includes(type);
    const operators: FilterField['operators'] = exact
      ? ['equals', 'exact', 'contains', 'startsWith']
      : ['contains', 'equals', 'startsWith'];
    if (type === 'date') operators.unshift('before', 'after');
    if (type === 'checkbox') items = ['true', 'false'];
    operators.push('empty', 'notEmpty');
    fields.push({
      id,
      label,
      operators,
      kind: type === 'date' ? 'date' : items.length ? 'choice' : 'text',
      choices: choices(items),
    });
  };
  for (const [id, name] of filterColumns) {
    if (config.hiddenFields.includes(id) || id === 'assignedToUid') continue;
    add(
      id,
      labelFor(config, id, name),
      ['lastContactAt', 'enquiryDate'].includes(id)
        ? 'date'
        : ['doNotContact', 'needsReview'].includes(id)
          ? 'checkbox'
          : 'text',
      options[id],
    );
  }
  for (const f of config.customFields) {
    if (!f.deleted && !config.hiddenFields.includes(f.id)) add(f.id, f.label, f.type, f.options);
  }
  if (assignees)
    fields.push({
      id: '$owner',
      label: 'Assigned to',
      kind: 'member',
      operators: ['equals'],
      unique: true,
      restricted: true,
      choices: [
        { label: 'Unassigned', value: '__unassigned__' },
        ...assignees.map((m) => ({ value: m.id, label: m.name + (m.active ? '' : ' (inactive)') })),
      ],
    });
  const priority = [
    'stage',
    '$owner',
    'source',
    'name',
    'company',
    'phone',
    'location',
    'enquiryDate',
  ];
  const rank = (field: FilterField) =>
    priority.includes(field.id) ? priority.indexOf(field.id) : priority.length;
  fields.sort((a, b) => rank(a) - rank(b));
  fields.push({
    id: '$search',
    label: 'All fields',
    operators: ['contains'],
    kind: 'search',
    unique: true,
  });
  return fields;
}

function conditions(v: LeadFilterValues) {
  const list: ColumnFilter[] = [];
  if (v.search) list.push({ field: '$search', op: 'contains', value: v.search });
  if (v.stage) list.push({ field: 'stage', op: 'equals', value: v.stage });
  if (v.source) list.push({ field: 'source', op: 'equals', value: v.source });
  if (v.assignee) list.push({ field: '$owner', op: 'equals', value: v.assignee });
  return list.concat(v.filters);
}
function toQuery(list: ColumnFilter[]) {
  const query: LeadFilterValues = { ...emptyFilters, filters: [] };
  for (const condition of list) {
    const { field, op, value } = condition;
    if (field === '$search') query.search = value;
    else if (field === '$owner') query.assignee = value;
    else if ((field === 'stage' || field === 'source') && op === 'equals' && !query[field])
      query[field] = value;
    else query.filters.push(condition);
  }
  return query;
}

export default function LeadFilters(props: Props) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const { mobile, applied, onApply, assignees, assigneesLoading, assigneesError } = props;
  const list = conditions(applied);
  const editor = (
    <>
      <TableFilter
        fields={buildFields(props)}
        applied={list}
        label="Filter leads"
        placeholder="Filter by column or search leads and comments…"
        quickField="$search"
        onApply={(next) => {
          onApply(toQuery(next));
          setOpen(false);
        }}
        onCancel={mobile ? () => setOpen(false) : undefined}
      />
      {assignees && assigneesLoading && <small role="status">Loading team…</small>}
      {assignees && <ErrorMessage error={assigneesError || ''} />}
    </>
  );
  if (!mobile) return <div className="lead-query">{editor}</div>;
  const count = list.length;
  return (
    <>
      <button
        ref={trigger}
        type="button"
        className="button mobile-lead-filter-trigger"
        aria-haspopup="dialog"
        aria-label={count ? 'Filter leads, ' + count + ' active' : 'Filter leads'}
        title="Filter leads"
        onClick={() => setOpen(true)}
      >
        <Filter size={18} />
        {count > 0 && (
          <span className="mobile-filter-count" aria-hidden>
            {count}
          </span>
        )}
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        returnFocusRef={trigger}
        title="Filter leads"
        description="Search leads and comments or match all selected conditions."
      >
        {editor}
      </Modal>
    </>
  );
}
