import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronsUpDown } from 'lucide-react';

export default function AccountDock({ compact, profile, children }: {
  compact: boolean;
  profile: ReactNode;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const items = () => Array.from(list.current?.querySelectorAll<HTMLElement>('button:not(:disabled), a[href]') ?? [])
    .filter(el => el.getClientRects().length);

  useLayoutEffect(() => {
    if (!open) return;
    if (compact) trigger.current?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    items()[0]?.focus({ preventScroll: true });
  }, [open, compact]);

  useEffect(() => {
    if (!open) return;
    function outside(event: Event) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
        trigger.current?.focus();
      } else if (['ArrowUp','ArrowDown','Home','End'].includes(event.key)) {
        event.preventDefault();
        const rows = items();
        const index = rows.indexOf(document.activeElement as HTMLElement);
        const step = event.key === 'ArrowDown' ? 1 : -1;
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? rows.length - 1
          : index < 0 ? (step > 0 ? 0 : rows.length - 1) : (index + step + rows.length) % rows.length;
        rows[next]?.focus();
      }
    }
    function onSelect(event: MouseEvent) {
      const target = event.target;
      if (target instanceof Element && list.current?.contains(target) && target.closest('button, a')) {
        setOpen(false);
        trigger.current?.focus({ preventScroll: true });
      }
    }
    const dock = root.current;
    dock?.addEventListener('keydown', onKeyDown);
    document.addEventListener('click', onSelect);
    const pointerEvent = compact ? 'click' : 'pointerdown';
    document.addEventListener(pointerEvent, outside, true);
    document.addEventListener('focusin', outside, true);
    return () => {
      dock?.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('click', onSelect);
      document.removeEventListener(pointerEvent, outside, true);
      document.removeEventListener('focusin', outside, true);
    };
  }, [open, compact]);

  return <div className="sidebar-bottom" ref={root}>
    <button type="button" className="sidebar-profile" ref={trigger} aria-label="Account and settings"
      aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(value => !value)}>
      {profile}
      <ChevronsUpDown size={15} aria-hidden="true" />
    </button>
    {open && <div id={id} role="group" aria-label="Account actions" ref={list}
      className="account-actions">
      {children}
    </div>}
  </div>;
}
