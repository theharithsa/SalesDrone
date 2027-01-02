import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronsUpDown, X } from 'lucide-react';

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
  const sheet = useRef<HTMLDialogElement>(null);
  const items = () => Array.from(list.current?.querySelectorAll<HTMLElement>('button:not(:disabled), a[href]') ?? [])
    .filter(el => el.getClientRects().length);

  function dismiss() {
    sheet.current?.close();
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }

  useLayoutEffect(() => {
    if (!open) return;
    const dialog = sheet.current;
    // The native top layer keeps the drawer behind the sheet inert, even at large zoom.
    dialog?.showModal();
    items()[0]?.focus({ preventScroll: true });
    function backdrop(event: MouseEvent) {
      if (dialog && event.target === dialog && event.clientY < dialog.getBoundingClientRect().top) dismiss();
    }
    dialog?.addEventListener('click', backdrop);
    return () => {
      dialog?.removeEventListener('click', backdrop);
      dialog?.close();
    };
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
        dismiss();
      } else if (!compact && ['ArrowUp','ArrowDown','Home','End'].includes(event.key)) {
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
    if (!compact) document.addEventListener('pointerdown', outside, true);
    document.addEventListener('focusin', outside, true);
    return () => {
      dock?.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('click', onSelect);
      document.removeEventListener('pointerdown', outside, true);
      document.removeEventListener('focusin', outside, true);
    };
  }, [open, compact]);

  const actions = <div ref={list} className="account-actions"
    role={compact ? 'group' : 'menu'} aria-label="Account actions" id={compact ? undefined : id}>
    {children}
  </div>;
  return <div className="sidebar-bottom" ref={root}>
    <button type="button" className="sidebar-profile" ref={trigger} aria-label="Account and settings"
      aria-haspopup={compact ? 'dialog' : 'menu'} aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(value => !value)}>
      {profile}
      <ChevronsUpDown size={15} aria-hidden="true" />
    </button>
    {open && (compact ? (
      <dialog id={id} className="account-sheet" aria-label="Profile" ref={sheet}
        onCancel={dismiss}>
        <div className="account-sheet-heading">
          Profile
          <button type="button" className="icon-button" aria-label="Close profile"
            onClick={dismiss}><X size={20} /></button>
        </div>
        {actions}
      </dialog>
    ) : actions)}
  </div>;
}
