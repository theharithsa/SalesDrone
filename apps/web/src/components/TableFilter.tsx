import { useEffect, useId, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  ChevronDown,
  Filter,
  List,
  Search,
  Type,
  UserRound,
  X,
} from 'lucide-react';
import type { ColumnFilter } from '../lib/lead-fields';

const comparisons = {
  contains: 'Contains',
  equals: 'Equals',
  exact: 'Exact match',
  startsWith: 'Starts with',
  empty: 'Is empty',
  notEmpty: 'Is not empty',
  before: 'Before',
  after: 'After',
};
type Operator = keyof typeof comparisons;
export type FilterField = {
  id: string;
  label: string;
  operators: Operator[];
  choices?: { label: string; value: string }[];
  kind?: 'member' | 'date' | 'text' | 'search' | 'choice';
  unique?: boolean;
  restricted?: boolean;
};
export const choices = (values: string[]) => values.map((value) => ({ label: value, value }));
const operatorName = (op: string) => comparisons[op as Operator] || op;
const displayOperator = (op: string) => (op === 'equals' ? '=' : operatorName(op).toLowerCase());
const fieldIcon = {
  member: UserRound,
  date: CalendarDays,
  text: Type,
  search: Search,
  choice: List,
};
function validDate(value: string) {
  const time = Date.parse(value + 'T00:00:00Z');
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(time) &&
    new Date(time).toISOString().startsWith(value)
  );
}
type Suggestion = { label: string; note?: string; icon?: typeof List; choose: () => void };
type Props = {
  fields: FilterField[];
  applied: ColumnFilter[];
  onApply: (conditions: ColumnFilter[]) => void;
  label: string;
  placeholder: string;
  quickField?: string;
  onCancel?: () => void;
  requiredChoice?: boolean;
};

// Keep drafts local, including removals in the phone dialog. External query changes
// (for example a dashboard drill-down) replace the entire draft.
export default function TableFilter(props: Props) {
  return <Editor key={JSON.stringify(props.applied)} {...props} />;
}
function Editor({
  fields,
  applied,
  onApply,
  label,
  placeholder,
  quickField,
  onCancel,
  requiredChoice,
}: Props) {
  const [draft, setDraft] = useState(applied);
  const [fieldId, setFieldId] = useState('');
  const [operator, setOp] = useState('');
  const op = requiredChoice ? fields[0].operators[0] : operator;
  const [text, setText] = useState('');
  const [index, setIndex] = useState(-1);
  const [open, setOpen] = useState(!!onCancel);
  const [active, setActive] = useState(-1);
  const input = useRef<HTMLInputElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const id = useId();
  const find = (key: string) => fields.find((f) => f.id === key);
  const field = requiredChoice ? fields[0] : find(fieldId);
  const quick = quickField ? find(quickField) : undefined;
  const dirty = JSON.stringify(draft) !== JSON.stringify(applied);
  const term = text.trim().toLowerCase();
  const editing = !!fieldId || !!text;
  const mobile = !!onCancel;
  const date = op === 'before' || op === 'after';
  const matches = (s: string) => s.toLowerCase().includes(term);
  const suggestions: Suggestion[] = [];
  const exactLabels = field?.restricted
    ? field.choices?.filter((c) => c.label.toLowerCase() === term)
    : undefined;
  const byValue = exactLabels?.length === 1 ? exactLabels[0] : undefined;
  const value = field?.restricted ? byValue?.value : op === 'exact' ? text : text.trim();
  const canFinish = !!(field && op && value && term && (!date || validDate(value)));
  const canSearch = !fieldId && !!quick && !!term;
  const valid = editing ? canFinish || canSearch : dirty || mobile;
  const show = open || mobile;
  // Keep the active step visible after adding conditions in a short dialog.
  useEffect(() => {
    if (!mobile) return;
    const area = input.current?.parentElement;
    if (area) area.scrollTop = area.scrollHeight;
  }, [mobile, draft, fieldId, op]);
  useEffect(() => {
    if (!open || mobile) return;
    const dismiss = (e: Event) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [open, mobile]);
  useEffect(() => {
    if (!mobile || !window.visualViewport) return;
    const dialog = root.current?.closest<HTMLElement>('[role=dialog]');
    const viewport = window.visualViewport;
    if (!dialog) return;
    // Mobile keyboards can shrink just the visual viewport, leaving CSS height unchanged.
    const fit = () => {
      dialog.toggleAttribute('data-compact-filter', viewport.height <= 580);
      if (viewport.scale !== 1 || viewport.height >= window.innerHeight - 80) {
        dialog.style.removeProperty('max-height');
        dialog.style.removeProperty('top');
        return;
      }
      dialog.style.maxHeight = Math.max(120, viewport.height - 16) + 'px';
      dialog.style.top = viewport.offsetTop + viewport.height / 2 + 'px';
    };
    fit();
    viewport.addEventListener('resize', fit);
    viewport.addEventListener('scroll', fit);
    return () => {
      viewport.removeEventListener('resize', fit);
      viewport.removeEventListener('scroll', fit);
      dialog.removeAttribute('data-compact-filter');
      dialog.style.removeProperty('max-height');
      dialog.style.removeProperty('top');
    };
  }, [mobile]);
  useEffect(() => {
    if (active >= 0)
      document.getElementById(id + '-' + active)?.scrollIntoView?.({ block: 'nearest' });
  }, [active, id]);

  function start(key = '', operator = '', at = -1, query = '') {
    setFieldId(key);
    setOp(operator);
    setIndex(at);
    setText(query);
    setActive(-1);
    setOpen(true);
    if (!mobile || query) input.current?.focus();
  }
  function cancel() {
    setDraft(applied);
    start();
    setOpen(false);
  }
  function commit(next: ColumnFilter[]) {
    setDraft(next);
    setFieldId('');
    setOp('');
    setText('');
    setIndex(-1);
    setActive(-1);
    setOpen(false);
    if (mobile || JSON.stringify(next) !== JSON.stringify(applied)) onApply(next);
  }
  function complete(f: FilterField, operator: string, v: string, apply = false) {
    const item = { field: f.id, op: operator, value: v };
    const at = index >= 0 ? index : f.unique ? draft.findIndex((t) => t.field === f.id) : -1;
    const next = at < 0 ? [...draft, item] : draft.map((t, i) => (i === at ? item : t));
    if (apply || requiredChoice || fields.length === 1) commit(next);
    else {
      setDraft(next);
      start();
    }
  }
  function submit() {
    if (canFinish && field && value) complete(field, op, value, true);
    else if (canSearch && quick) complete(quick, quick.operators[0], text.trim(), true);
    else if (!editing) commit(draft);
  }
  function remove(at: number) {
    const next = at < 0 ? [] : draft.filter((_, i) => i !== at);
    if (!mobile && !dirty && !editing) commit(next);
    else {
      setDraft(next);
      start();
    }
  }
  function edit(at: number) {
    const item = draft[at],
      f = find(item.field);
    if (!f) return;
    if (requiredChoice) {
      start();
      return;
    }
    start(
      f.id,
      ['empty', 'notEmpty'].includes(item.op) ? '' : item.op,
      at,
      f.choices?.length ? '' : item.value,
    );
    input.current?.select();
  }
  function back() {
    if (!requiredChoice && op && field && field.operators.length > 1) start(field.id, '', index);
    else start();
  }
  const limit = draft.filter((t) => !find(t.field)?.unique).length >= 16;
  if (!field) {
    if (canSearch && quick)
      suggestions.push({ label: 'Search for “' + text.trim() + '”', icon: Search, choose: submit });
    for (const f of fields) {
      if (f.kind === 'search' || (!f.unique && limit) || !matches(f.label)) continue;
      suggestions.push({
        label: f.label,
        icon: fieldIcon[f.kind || 'text'],
        choose: () => {
          const at = f.unique ? draft.findIndex((t) => t.field === f.id) : -1;
          start(f.id, f.operators.length === 1 ? f.operators[0] : '', at);
        },
      });
    }
  } else if (field && !op) {
    for (const operator of field.operators) {
      if (!matches(operatorName(operator)) && !(term === '=' && operator === 'equals')) continue;
      suggestions.push({
        label: operatorName(operator),
        note:
          operator === 'exact'
            ? field.id === 'company'
              ? 'Ignores case'
              : 'Saved spelling'
            : operator === 'equals'
              ? 'Ignores case and outer spaces'
              : '',
        choose: () => {
          if (operator === 'empty' || operator === 'notEmpty') complete(field, operator, '');
          else start(field.id, operator, index);
        },
      });
    }
  } else if (field) {
    for (const c of field.choices || []) {
      if (matches(c.label))
        suggestions.push({ label: c.label, choose: () => complete(field, op, c.value) });
    }
    if (canFinish && !field.restricted && value && !field.choices?.some((c) => c.value === value))
      suggestions.push({
        label: 'Use “' + value + '”',
        icon: Check,
        choose: () => complete(field, op, value),
      });
  }
  const heading = requiredChoice
    ? label
    : field
      ? op
        ? field.label + ' ' + displayOperator(op)
        : 'Choose a comparison'
      : 'Suggestions';
  const prompt = requiredChoice
    ? placeholder
    : field
      ? op
        ? date
          ? 'YYYY-MM-DD'
          : field.choices?.length
            ? 'Find a value…'
            : 'Enter a value…'
        : 'Comparison…'
      : draft.length && fields.length > 1
        ? 'Add a filter…'
        : placeholder;
  return (
    <div
      className={'query-bar' + (mobile ? ' query-dialog' : '')}
      ref={root}
      role="group"
      aria-label={label + ' filters'}
      data-dtrum-mask=""
      data-dt-mask=""
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <div className="query-box">
        <label htmlFor={id + '-input'}>
          <Filter size={16} aria-hidden />
          <span className="sr-only">{label}</span>
        </label>
        <div className="query-content">
          {draft.map((item, i) => {
            if (index === i) return null;
            const f = find(item.field);
            const name = f?.label || 'Unavailable field';
            const display =
              f?.choices?.find((c) => c.value === item.value)?.label ??
              (f?.restricted ? 'Member unavailable' : item.value);
            const desc = name + ' ' + displayOperator(item.op) + ' ' + display;
            return (
              <span key={i} className="query-token">
                <button
                  type="button"
                  disabled={!f}
                  onClick={() => edit(i)}
                  title={desc}
                  aria-label={'Edit ' + desc.trim()}
                >
                  <b>{name}</b>
                  <em>{displayOperator(item.op)}</em>
                  {display && <span>{display}</span>}
                  {requiredChoice && <ChevronDown size={14} />}
                </button>
                {!requiredChoice && (
                  <button
                    type="button"
                    aria-label={'Remove ' + desc.trim()}
                    onClick={() => remove(i)}
                  >
                    <X size={14} />
                  </button>
                )}
              </span>
            );
          })}
          {field && !requiredChoice && (
            <button className="query-step" type="button" aria-label="Previous step" onClick={back}>
              <ArrowLeft size={14} />
              {field.label} {op && displayOperator(op)}
            </button>
          )}
          <input
            id={id + '-input'}
            ref={input}
            role="combobox"
            aria-label={
              field && !requiredChoice ? field.label + (op ? ' value' : ' comparison') : label
            }
            aria-autocomplete="list"
            aria-expanded={show}
            aria-controls={show ? id : undefined}
            aria-activedescendant={show && suggestions[active] ? id + '-' + active : undefined}
            autoComplete="off"
            spellCheck={false}
            placeholder={prompt}
            value={text}
            maxLength={
              field && field.id !== quickField
                ? op === 'equals' && ['stage', 'source'].includes(field.id)
                  ? 100
                  : 400
                : 200
            }
            onFocus={() => setOpen(true)}
            onClick={() => setOpen(true)}
            onChange={(e) => {
              setText(e.target.value);
              setOpen(true);
              setActive(-1);
            }}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing) return;
              if (e.key === 'Escape' && !mobile) {
                e.stopPropagation();
                cancel();
              } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault();
                setOpen(true);
                const n = suggestions.length;
                if (n)
                  setActive(
                    e.key === 'ArrowDown' ? (active + 1) % n : active <= 0 ? n - 1 : active - 1,
                  );
              } else if (e.key === 'Enter') {
                e.preventDefault();
                if (show && suggestions[active]) suggestions[active].choose();
                else if (valid) submit();
                else if (suggestions.length && !requiredChoice && (!op || !field?.restricted)) {
                  setOpen(true);
                  suggestions[0].choose();
                }
              } else if (e.key === 'Backspace' && !text) {
                if (fieldId) back();
                else if (draft.length && !requiredChoice) edit(draft.length - 1);
              }
            }}
          />
        </div>
        {editing ? (
          <button
            className="query-tool"
            type="button"
            aria-label="Cancel condition"
            onClick={() => start()}
          >
            <X size={16} />
          </button>
        ) : (
          !mobile &&
          !requiredChoice &&
          draft.length > 1 && (
            <button
              className="query-tool"
              type="button"
              aria-label="Clear all filters"
              onClick={() => remove(-1)}
            >
              <X size={17} />
            </button>
          )
        )}
        {!mobile && (dirty || editing) && (
          <button
            type="button"
            className="query-tool query-apply"
            disabled={!valid}
            title="Apply filters"
            aria-label="Apply filters"
            onClick={submit}
          >
            <span>Apply</span>
            <ArrowRight size={16} />
          </button>
        )}
      </div>
      {show && (
        <div className="query-panel">
          <div className="query-heading">
            {heading}
            {limit && !fieldId ? ' · 16 conditions reached' : ''}
          </div>
          <div
            role="listbox"
            id={id}
            aria-label={heading}
            className="query-options"
            key={fieldId + op + term}
          >
            {suggestions.map(({ label: caption, note, icon: Icon, choose }, i) => (
              <button
                type="button"
                tabIndex={-1}
                role="option"
                aria-selected={i === active}
                id={id + '-' + i}
                key={i}
                aria-label={caption}
                onMouseDown={(e) => e.preventDefault()}
                onClick={choose}
              >
                {Icon && <Icon size={16} aria-hidden />}
                <span>{caption}</span>
                {note && <small>{note}</small>}
              </button>
            ))}
          </div>
          {!suggestions.length && (
            <div className="query-hint" role="status">
              {!field
                ? 'No matching fields'
                : !op
                  ? 'No matching comparisons'
                  : date
                    ? 'Enter a valid date as YYYY-MM-DD.'
                    : field.restricted
                      ? 'No matching values'
                      : 'Type a value, then press Enter or Apply.'}
            </div>
          )}
          {!mobile && (
            <div className="query-foot">
              <span>
                <kbd>↵</kbd> {suggestions[active] || !valid ? 'Select' : 'Apply'}
              </span>
              <span>
                <kbd>↑ ↓</kbd> Navigate
              </span>
              <span>
                <kbd>Esc</kbd> Cancel
              </span>
              {fields.length > 1 && <span>Match all conditions</span>}
            </div>
          )}
        </div>
      )}
      {mobile && (
        <div className="query-actions">
          <button type="button" className="text-button" onClick={() => remove(-1)}>
            Reset
          </button>
          <button type="button" className="button" onClick={onCancel}>
            Cancel
          </button>
          <button
            type="button"
            className="button primary"
            aria-label="Apply filters"
            disabled={!valid}
            onClick={submit}
          >
            Apply
          </button>
        </div>
      )}
    </div>
  );
}
