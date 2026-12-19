import {
  createContext,
  useLayoutEffect,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ArrowDown,
  ArrowUp,
  Columns3,
  Eye,
  EyeOff,
  GripVertical,
  Search,
} from 'lucide-react';
import { readStored, writeStored } from '../lib/browser-storage';
import { Modal } from './UI';

export const TableOwner = createContext('demo');
export type Column = readonly [string, string];
type Layout = {
  order: string[];
  hidden: string[];
  fixed?: boolean;
  widths?: Record<string, number>;
};
// At laptop widths keep the default worksheet visible without overriding a user's resize.
const laptopWidths: Record<string, number> = {
  title: 250, lead: 190, responsible: 150, dueAt: 180, actions: 195,
  name: 160, company: 134, phone: 148, stage: 154, assignedToUid: 127, leadScore: 114, lastContactAt: 132,
};
const dimensions: Record<string, [number, number]> = {
  contactName: [152, 145],
  leadCount: [108, 108],
  openTaskCount: [120, 120],
  owner: [160, 145],
  name: [185, 154],
  title: [280, 167],
  stage: [156, 148],
  leadScore: [118, 120],
  phone: [165, 150],
  company: [172, 174],
  assignedToUid: [150, 143],
  lastContactAt: [146, 140],
  email: [230, 210],
  lead: [210, 172],
  responsible: [166, 143],
  dueAt: [186, 167],
  actions: [195, 155],
  enquiryDate: [140, 128],
  source: [154, 145],
};
const companyWidths: Record<string, number> = { name: 250, lastContactAt: 156, actions: 148 };
const compactCompanyWidths: Record<string, number> = {
  name: 170, contactName: 136, lastContactAt: 149, actions: 148, owner: 140, openTaskCount: 116,
};
const lowerBound = (id: string) => (id === 'actions' ? 148 : 108);
const clamp = (n: number, min: number, max: number) => Math.min(Math.max(n, min), max);

function restore(key: string): Layout {
  try {
    const saved = JSON.parse(readStored('localStorage', key) || 'null');
    if (
      Array.isArray(saved?.order) &&
      Array.isArray(saved?.hidden) &&
      [...saved.order, ...saved.hidden].every((id) => typeof id === 'string')
    )
      return saved;
  } catch {
    /* An old or damaged browser preference can be reset safely. */
  }
  return { order: [], hidden: [] };
}

export function useWorkspaceTable(
  view: string,
  fields: readonly Column[],
  pinned: string,
  owner?: string,
  defaults?: string[],
) {
  const user = useContext(TableOwner);
  const key = 'salesdrone.columns.' + (owner || user) + '.' + view;
  const [saved, setSaved] = useState(() => ({ key, layout: restore(key) }));
  const layout = saved.key === key ? saved.layout : restore(key);
  const ids = fields.map(([id]) => id);
  const initialHidden = defaults ? ids.filter((k) => !defaults.includes(k)) : [];
  const fixed = layout.fixed !== false;
  const ordered = [...new Set([...layout.order.filter((id) => ids.includes(id)), ...ids])];
  if (fixed && ordered.includes(pinned))
    ordered.unshift(...ordered.splice(ordered.indexOf(pinned), 1));
  const columns = ordered.filter(
    (id) => id === pinned || !(layout.order.length ? layout.hidden : initialHidden).includes(id),
  );
  const [draft, setDraft] = useState<Layout>();
  const [query, setQuery] = useState('');
  const [includeHidden, setIncludeHidden] = useState(true);
  const [sort, setSort] = useState<{ id: string; direction: number }>();
  const [temporary, setTemporary] = useState(false);
  const grip = useRef<string>('');
  const label = (id: string) => fields.find(([k]) => k === id)?.[1] || id;
  const trigger = useRef<HTMLButtonElement>(null);
  const move = (id: string, to: number) => {
    if (
      !draft ||
      (draft.fixed !== false && (id === pinned || to === 0)) ||
      to < 0 ||
      to >= draft.order.length ||
      !draft.order.includes(id)
    )
      return;
    const order = draft.order.filter((k) => k !== id);
    order.splice(to, 0, id);
    setDraft({ ...draft, order });
  };
  const hidden = ids.length - columns.length;
  const [scroller, setScroller] = useState<HTMLDivElement | null>(null);
  const [viewport, setViewport] = useState({ width: 0, left: false, right: false });
  const [sizing, setSizing] = useState<{ id: string; width: number }>();
  const start = useRef({ x: 0, width: 0 });
  const measureKey = columns.join('|');
  useLayoutEffect(() => {
    const el = scroller;
    if (!el) return;
    const measure = () => {
      // A hidden worksheet keeps its last visible geometry while a lead is open.
      const width = el.clientWidth;
      if (!width) return;
      const left = el.scrollLeft > 1,
        right = el.scrollLeft + width < el.scrollWidth - 1;
      setViewport((old) =>
        old.width === width && old.left === left && old.right === right
          ? old
          : { width, left, right },
      );
    };
    const observer =
      typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(measure);
    observer?.observe(el);
    if (el.firstElementChild) observer?.observe(el.firstElementChild);
    el.addEventListener('scroll', measure, { passive: true });
    measure();
    return () => {
      observer?.disconnect();
      el.removeEventListener('scroll', measure);
    };
  }, [measureKey, view, owner, scroller]);
  function save(next: Layout) {
    setTemporary(!writeStored('localStorage', key, JSON.stringify(next)));
    setSaved({ key, layout: next });
  }
  // Row numbers are presentation only, outside saved layouts and sorting.
  const gutter = view === 'leads' ? 48 : 0;
  const small = viewport.width > 0 && viewport.width < 640;
  const cap = (id: string) =>
    id === pinned && fixed && columns.length > 1 && viewport.width
      ? Math.max(119, Math.floor(viewport.width * 0.48))
      : 520;
  const preferred = (id: string) => {
    const stored = layout.widths?.[id];
    const compact = (view === 'leads' && viewport.width - gutter >= 969 && viewport.width - gutter < 1092)
      || (view === 'tasks' && viewport.width >= 965 && viewport.width < 1037);
    const directory = viewport.width < 1094 ? compactCompanyWidths : companyWidths;
    const base = (view === 'companies' && !small && directory[id]) || (compact && laptopWidths[id]) || (dimensions[id] || [156, 145])[small ? 1 : 0];
    return clamp(
      sizing?.id === id ? sizing.width : typeof stored === 'number' ? stored : base,
      lowerBound(id),
      cap(id),
    );
  };
  // Fit a complete adjacent field alongside a frozen identity on narrow screens.
  const width = (id: string) => {
    if (small && fixed && id !== pinned && !layout.widths?.[id] && sizing?.id !== id)
      return Math.max(lowerBound(id), viewport.width - preferred(pinned));
    return preferred(id);
  };
  const setWidth = (id: string, n?: number) => {
    const widths = { ...layout.widths };
    if (n === undefined) delete widths[id];
    else widths[id] = clamp(n, lowerBound(id), cap(id));
    save({ ...layout, widths });
    setSizing(undefined);
  };
  function scroll(direction: number) {
    if (!scroller) return;
    const offsets = gutter ? [0, gutter] : [0];
    for (const id of columns.slice(fixed ? 1 : 0))
      offsets.push(offsets[offsets.length - 1] + width(id));
    const target =
      direction > 0
        ? offsets.find((x) => x > scroller.scrollLeft + 1)
        : offsets.reverse().find((x) => x < scroller.scrollLeft - 1);
    if (target !== undefined)
      scroller.scrollTo({
        left: target,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      });
  }
  const toolbar = (
    <div className="table-tools">
      {(viewport.left || viewport.right) && (
        <div className="column-nav">
          <button
            className="icon-button"
            aria-label="Previous columns"
            disabled={!viewport.left}
            onClick={() => scroll(-1)}
          >
            <ChevronLeft size={17} />
          </button>
          <button
            className="icon-button"
            aria-label="Next columns"
            disabled={!viewport.right}
            onClick={() => scroll(1)}
          >
            <ChevronRight size={17} />
          </button>
        </div>
      )}
      {temporary && (
        <small role="status">
          Browser storage unavailable. These changes last until you leave this view.
        </small>
      )}
      <button
        ref={trigger}
        className="table-settings"
        title="Configure columns"
        aria-haspopup="dialog"
        onClick={() => {
          setQuery('');
          setIncludeHidden(true);
          setDraft({
            ...layout,
            order: ordered,
            hidden: ordered.filter((id) => !columns.includes(id)),
          });
        }}
      >
        <Columns3 size={16} />
        {hidden ? hidden + (hidden === 1 ? ' hidden column' : ' hidden columns') : 'Columns'}
      </button>
      <Modal
        title="Columns"
        description="Drag or use the arrows to reorder. Changes apply to this browser."
        open={!!draft}
        onClose={() => setDraft(undefined)}
        returnFocusRef={trigger}
      >
        {draft && (
          <div className="column-picker">
            <div className="column-actions">
              <label>
                <Search size={17} />
                <input
                  aria-label="Search columns"
                  type="search"
                  placeholder="Search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>
              <button className="button" onClick={() => setDraft({ ...draft, hidden: [] })}>
                Show all
              </button>
              <button
                className="button"
                onClick={() => setDraft({ ...draft, hidden: ids.filter((k) => k !== pinned) })}
              >
                Hide all
              </button>
            </div>
            <div className="column-info">
              <label>
                <input
                  type="checkbox"
                  checked={includeHidden}
                  onChange={(e) => setIncludeHidden(e.target.checked)}
                />{' '}
                List hidden columns
              </label>
              <span aria-live="polite">
                Showing {ids.length - draft.hidden.length} of {ids.length}
              </span>
            </div>
            <label className="fixed-column">
              <input
                type="checkbox"
                checked={draft.fixed !== false}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    fixed: e.target.checked,
                    order: e.target.checked
                      ? [pinned, ...draft.order.filter((id) => id !== pinned)]
                      : draft.order,
                  })
                }
              />
              Keep {label(pinned)} visible while scrolling
            </label>
            <ul>
              {draft.order.map((id, i) => {
                const off = draft.hidden.includes(id);
                if (
                  (off && !includeHidden) ||
                  !label(id).toLowerCase().includes(query.trim().toLowerCase())
                )
                  return null;
                return (
                  <li
                    key={id}
                    draggable
                    onDragStart={(e) => {
                      grip.current = id;
                      e.dataTransfer.setData('text/plain', id);
                    }}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      move(grip.current, i);
                    }}
                    onDragEnd={() => {
                      grip.current = '';
                    }}
                  >
                    <GripVertical size={16} />
                    <span>{label(id)}</span>
                    <small>{off ? 'Hidden' : id === pinned ? 'Required' : ''}</small>
                    <button
                      className="icon-button"
                      aria-label={'Move ' + label(id) + ' up'}
                      disabled={!i || (draft.fixed !== false && i === 1)}
                      onClick={() => move(id, i - 1)}
                    >
                      <ArrowUp size={15} />
                    </button>
                    <button
                      className="icon-button"
                      aria-label={'Move ' + label(id) + ' down'}
                      disabled={i === ids.length - 1 || (draft.fixed !== false && id === pinned)}
                      onClick={() => move(id, i + 1)}
                    >
                      <ArrowDown size={15} />
                    </button>
                    <button
                      className="icon-button"
                      disabled={id === pinned}
                      aria-label={(off ? 'Show ' : 'Hide ') + label(id)}
                      onClick={() =>
                        setDraft({
                          ...draft,
                          hidden: off
                            ? draft.hidden.filter((k) => k !== id)
                            : [...draft.hidden, id],
                        })
                      }
                    >
                      {off ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </li>
                );
              })}
            </ul>
            <div className="column-actions">
              <button
                className="text-button"
                onClick={() => setDraft({ order: ids, hidden: initialHidden })}
              >
                Reset to default
              </button>
              <button className="button" onClick={() => setDraft(undefined)}>
                Cancel
              </button>
              <button
                className="button primary"
                onClick={() => {
                  save(draft);
                  setDraft(undefined);
                  scroller?.scrollTo?.(0, 0);
                }}
              >
                Apply
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
  const header = (
    <>
      <colgroup>
        {gutter > 0 && <col style={{ width: gutter }} />}
        {columns.map((id) => (
          <col key={id} style={{ width: width(id) }} />
        ))}
      </colgroup>
      <thead>
        <tr>
          {gutter > 0 && <th scope="col" className="row-number" aria-label="Serial number">Sl. No.</th>}
          {columns.map((id) => {
            const dir = sort?.id === id ? sort.direction : 0;
            return (
              <th
                key={id}
                data-field={id}
                scope="col"
                aria-sort={dir === 1 ? 'ascending' : dir === -1 ? 'descending' : 'none'}
              >
                {id === 'actions' ? (
                  label(id)
                ) : (
                  <button
                    title={'Sort loaded rows by ' + label(id)}
                    onClick={() =>
                      setSort(dir === -1 ? undefined : { id, direction: dir ? -1 : 1 })
                    }
                  >
                    <span>{label(id)}</span>
                    {dir === 1 ? (
                      <ArrowUp size={14} />
                    ) : dir === -1 ? (
                      <ArrowDown size={14} />
                    ) : null}
                  </button>
                )}
                <span
                  className="resize-column"
                  tabIndex={0}
                  role="slider"
                  aria-valuetext={width(id) + " pixels"}
                  aria-label={'Resize ' + label(id)}
                  title="Drag to resize, double-click to reset"
                  aria-valuemin={lowerBound(id)}
                  aria-valuemax={cap(id)}
                  aria-valuenow={width(id)}
                  onDoubleClick={() => setWidth(id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') setWidth(id);
                    if (e.key==='Home' || e.key==='End') {
                      e.preventDefault();
                      setWidth(id, e.key==='Home' ? lowerBound(id) : cap(id));
                      return;
                    }
                    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
                    e.preventDefault();
                    setWidth(id, width(id) + (e.key === 'ArrowRight' ? 16 : -16));
                  }}
                  onPointerDown={(e) => {
                    if (e.button !== 0) return;
                    start.current = { x: e.clientX, width: width(id) };
                    e.currentTarget.setPointerCapture(e.pointerId);
                  }}
                  onPointerMove={(e) => {
                    if (e.currentTarget.hasPointerCapture(e.pointerId))
                      setSizing({ id, width: start.current.width + e.clientX - start.current.x });
                  }}
                  onPointerUp={(e) => {
                    if (sizing?.id === id) setWidth(id, sizing.width);
                    e.currentTarget.releasePointerCapture(e.pointerId);
                  }}
                  onPointerCancel={() => setSizing(undefined)}
                />
              </th>
            );
          })}
        </tr>
      </thead>
    </>
  );
  function render(body: ReactNode) {
    return (
      <div
        className="table-viewport"
        role="region"
        aria-label={view + ' table'}
        ref={setScroller}
        data-fixed={fixed && columns.length > 1}
        data-scrolled={viewport.left}
        style={{ scrollPaddingInlineStart: fixed ? width(pinned) : 0 }}
      >
        <table
          className={'workspace-table ' + view + '-grid'}
          aria-label={view}
          style={{
            width: Math.max(
              viewport.width,
              columns.reduce((sum, id) => sum + width(id), gutter),
            ),
          }}
        >
          {header}
          <tbody>{body}</tbody>
        </table>
      </div>
    );
  }
  function sorted<T>(rows: T[], value: (row: T, id: string) => unknown) {
    if (!sort || !columns.includes(sort.id)) return rows;
    const compare = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
    return rows
      .slice()
      .sort(
        (a, b) =>
          sort.direction *
          compare.compare(String(value(a, sort.id) ?? ''), String(value(b, sort.id) ?? '')),
      );
  }
  return { columns, toolbar, sorted, render };
}
export const taskColumns: Column[] = [
  ['title', 'Task'],
  ['lead', 'Lead'],
  ['responsible', 'Responsible'],
  ['dueAt', 'Due'],
  ['actions', 'Actions'],
];
export function TableCells({
  columns,
  cells,
}: {
  columns: string[];
  cells: Record<string, ReactNode>;
}) {
  return (
    <>
      {columns.map((id) => (
        <td key={id} data-field={id}>
          {cells[id]}
        </td>
      ))}
    </>
  );
}
