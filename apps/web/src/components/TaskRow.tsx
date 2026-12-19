import MemberName from './MemberName';
import { TableCells, taskColumns } from './WorkspaceTable';
import { LeadAvatar } from './LeadAvatar';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Check, X, Clock, MoreHorizontal, CalendarClock } from 'lucide-react';
import { LeadName } from './UI';
import { displayDate } from '../lib/types';
import { scaleFromCSS } from '../lib/display-scale';
import type { Lead, Task } from '../lib/types';
export default function TaskRow({
  columns = taskColumns.map(([id]) => id),
  task,
  lead,
  timezone,
  onOpen,
  onComplete,
  onSnooze,
  onCancel,
  onReschedule,
  onEdit,
  onDelete,
  disabled,
  canComplete = true,
}: {
  columns?: string[];
  task: Task;
  lead?: Pick<Lead, 'id' | 'name' | 'company' | 'photoId' | 'avatarId'>;
  timezone: string;
  onOpen: () => void;
  onComplete: () => void;
  onSnooze?: () => void;
  onCancel?: () => void;
  onReschedule?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  disabled: boolean;
  canComplete?: boolean;
}) {
  const menuRef = useRef<HTMLDetailsElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const closeOnEscape = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Escape' && menuRef.current) {
      menuRef.current.open = false;
      menuRef.current.querySelector('summary')?.focus();
      event.stopPropagation();
    }
  };
  useEffect(() => {
    if (!menuOpen) return;
    const outside = (event: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node))
        menuRef.current.open = false;
    };
    document.addEventListener('pointerdown', outside);
    const viewport = menuRef.current?.closest('.table-viewport');
    function dismiss() {
      if (menuRef.current) menuRef.current.open = false;
    }
    viewport?.addEventListener('scroll', dismiss);
    window.addEventListener('resize', dismiss);
    window.addEventListener('scroll', dismiss);
    return () => {
      document.removeEventListener('pointerdown', outside);
      viewport?.removeEventListener('scroll', dismiss);
      window.removeEventListener('resize', dismiss);
      window.removeEventListener('scroll', dismiss);
    };
  }, [menuOpen]);
  const action = (run: () => void) => {
    if (menuRef.current) {
      menuRef.current.open = false;
      menuRef.current.querySelector('summary')?.focus();
    }
    run();
  };
  const overdue = task.state === 'Pending' && Date.parse(task.dueAt) < Date.now();
  return (
    <tr data-state={task.state}>
      <TableCells
        columns={columns}
        cells={{
          title: (
            <div className="task-identity">
              <button
                className={'task-check ' + (task.state === 'Completed' ? 'complete' : '')}
                aria-label={
                  (task.state === 'Completed'
                    ? 'Completed: '
                    : task.state === 'Cancelled'
                      ? 'Cancelled: '
                      : 'Complete ') + task.title
                }
                disabled={disabled || !canComplete || task.state !== 'Pending'}
                onClick={onComplete}
              >
                <span className="task-check-symbol" aria-hidden="true">
                  {task.state === 'Completed' ? (
                    <Check size={14} />
                  ) : task.state === 'Cancelled' ? (
                    <X size={14} />
                  ) : null}
                </span>
              </button>
              <button
                title={task.title}
                className="task-body"
                onClick={onOpen}
                aria-label={task.title}
              >
                <span className="task-title">{task.title}</span>
                <span className="task-context">
                  {task.leadId ? 'Lead follow-up' : 'Personal reminder'}
                </span>
              </button>
            </div>
          ),
          lead: (
            <div className={'task-lead' + (!task.leadId ? ' task-lead-personal' : '')}>
              <span className="task-lead-label">Lead</span>
              {lead ? (
                <>
                  <a className="lead-avatar-inline" href={'/leads/' + encodeURIComponent(lead.id)}>
                    <LeadAvatar leadId={lead.id} name={lead.name} avatarId={lead.avatarId} photoId={lead.photoId} />
                    <LeadName name={lead.name} />
                  </a>
                </>
              ) : (
                <span className="muted">{task.leadId ? 'Lead unavailable' : '—'}</span>
              )}
            </div>
          ),
          responsible: (
            <div className="task-responsible">
              <span className="task-lead-label">Responsible</span>
              <MemberName name={task.responsible?.name || 'You'} />
            </div>
          ),
          dueAt: (
            <div className="task-time">
              <span className={overdue ? 'overdue' : ''}>
                {overdue ? <span className="overdue-dot" /> : <Clock size={12} />}{' '}
                <span className="sr-only">Due </span>
                <time dateTime={task.dueAt}>{displayDate(task.dueAt, timezone)}</time>
              </span>
              {overdue ? (
                <small>Overdue</small>
              ) : task.state !== 'Pending' ? (
                <small>{task.state}</small>
              ) : null}
            </div>
          ),
          actions: (
            <div className="task-actions">
              {task.state === 'Pending' && onReschedule ? (
                <button
                  className="button task-reschedule"
                  aria-label="Reschedule"
                  onClick={onReschedule}
                  disabled={disabled}
                >
                  <CalendarClock size={16} />
                  <span>Reschedule</span>
                </button>
              ) : null}
              {(task.state === 'Pending' && (onSnooze || onCancel)) || onEdit || onDelete ? (
                <details
                  ref={menuRef}
                  className="task-menu"
                  onBlur={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget as Node))
                      event.currentTarget.open = false;
                  }}
                  onToggle={(event) => {
                    const details = event.currentTarget;
                    setMenuOpen(details.open);
                    if (!details.open) return;
                    const menu = details.querySelector(':scope > div') as HTMLElement | null;
                    const trigger = details.querySelector('summary');
                    if (!menu || !trigger) return;
                    details.dataset.placement = 'below';
                    const anchor = trigger.getBoundingClientRect();
                    const top = Math.max(
                      0,
                      document.querySelector('.topbar')?.getBoundingClientRect().bottom || 0,
                    );
                    const navigation = document
                      .querySelector('.bottom-nav')
                      ?.getBoundingClientRect();
                    const bottom =
                      navigation && navigation.height ? navigation.top : window.innerHeight;
                    const above = Math.max(0, anchor.top - top - 8);
                    const below = Math.max(0, bottom - anchor.bottom - 8);
                    const placeAbove =
                      menu.scrollHeight *
                        scaleFromCSS(getComputedStyle(document.documentElement).zoom) >
                        below && above > below;
                    details.dataset.placement = placeAbove ? 'above' : 'below';
                    const scale = scaleFromCSS(getComputedStyle(document.documentElement).zoom);
                    menu.style.right = Math.max(8, window.innerWidth - anchor.right) / scale + 'px';
                    menu.style.top = placeAbove ? 'auto' : (anchor.bottom + 4) / scale + 'px';
                    menu.style.bottom = placeAbove
                      ? (window.innerHeight - anchor.top + 4) / scale + 'px'
                      : 'auto';
                    menu.style.setProperty(
                      '--task-menu-room',
                      Math.max(
                        1,
                        (placeAbove ? above : below) /
                          scaleFromCSS(getComputedStyle(document.documentElement).zoom),
                      ) + 'px',
                    );
                  }}
                >
                  <summary onKeyDown={closeOnEscape} aria-label={'Actions for ' + task.title}>
                    <MoreHorizontal size={18} />
                  </summary>
                  <div>
                    {onEdit ? (
                      <button
                        onKeyDown={closeOnEscape}
                        onClick={() => action(onEdit)}
                        disabled={disabled}
                      >
                        Edit task
                      </button>
                    ) : null}
                    {task.state === 'Pending' ? (
                      <>
                        {onSnooze ? (
                          <button
                            onKeyDown={closeOnEscape}
                            onClick={() => action(onSnooze)}
                            disabled={disabled}
                          >
                            Snooze 1 hour
                          </button>
                        ) : null}
                        {onCancel ? (
                          <button
                            onKeyDown={closeOnEscape}
                            onClick={() => action(onCancel)}
                            disabled={disabled}
                          >
                            Cancel task
                          </button>
                        ) : null}
                      </>
                    ) : null}
                    {onDelete ? (
                      <button
                        onKeyDown={closeOnEscape}
                        className="danger"
                        onClick={() => action(onDelete)}
                        disabled={disabled}
                      >
                        Delete task
                      </button>
                    ) : null}
                  </div>
                </details>
              ) : null}
            </div>
          ),
        }}
      />
    </tr>
  );
}
