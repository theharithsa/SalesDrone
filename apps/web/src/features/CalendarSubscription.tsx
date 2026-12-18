import { useEffect, useRef, useState } from 'react';
import { CalendarSync } from 'lucide-react';
import { Modal } from '../components/UI';
import { api } from '../lib/api';
import { preproductionBuild } from '../lib/firebase';

type Status = { active: boolean; enabled: boolean; version: number };
type Action = 'create' | 'rotate' | 'revoke';
const endpoint = '/calendar/subscription';

export function CalendarSubscription({ demo }: { demo: boolean }) {
  const trigger = useRef<HTMLButtonElement>(null);
  const secret = useRef<string | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<Status>();
  const [confirm, setConfirm] = useState<Action>();
  const [canCopy, setCanCopy] = useState(false);
  const [message, setMessage] = useState('');
  useEffect(() => {
    if (!open || demo) return;
    const abort = new AbortController();
    api<Status>(endpoint, 'GET', undefined, undefined, abort.signal)
      .then(value => { if (!abort.signal.aborted) setStatus(value); })
      .catch(() => { if (!abort.signal.aborted) setMessage('Could not check your link. Close and try again.'); });
    return () => { abort.abort(); secret.current = null; };
  }, [open, demo]);

  if (!preproductionBuild && !demo) return null;
  function close() {
    if (busy) return;
    secret.current = null;
    setCanCopy(false);
    setStatus(undefined);
    setConfirm(undefined);
    setMessage('');
    setOpen(false);
  }

  async function change(action: Action) {
    if (!status || demo || busy) return;
    setBusy(true);
    setMessage('');
    setConfirm(undefined);
    secret.current = null;
    setCanCopy(false);
    try {
      const { url, ...next } = await api<Status & { url?: string }>(endpoint, 'POST',
        { action, expectedVersion: status.version }, crypto.randomUUID());
      setStatus(next);
      if (url) {
        secret.current = url;
        setCanCopy(true);
        setMessage('Copy your private link before closing this window.');
      } else setMessage(next.active ? 'Replace the link to get a new copy.' : 'Your link has been revoked.');
    } catch {
      setStatus(undefined);
      setMessage('Could not confirm the change. Close and reopen to check your link.');
    } finally { setBusy(false); }
  }

  async function copy() {
    if (!secret.current) return;
    try {
      await navigator.clipboard.writeText(secret.current);
      setMessage('Link copied. Paste it into your calendar app.');
    } catch {
      setMessage('Allow clipboard access in your browser and try again.');
    }
  }

  return <>
    <button type="button" className="button calendar-snapshot" ref={trigger}
      title="Subscribe" aria-label="Subscribe" onClick={() => setOpen(true)}>
      <CalendarSync size={17}/><span>Subscribe</span>
    </button>
    <Modal title="Calendar subscription" description="Connect your personal calendar to SalesDrone." open={open} returnFocusRef={trigger} onClose={close}>
      <div className="calendar-subscription" data-dt-mask>
        <p>See your pending tasks and reminders for the next 30 days. Events show due times and generic titles.</p>
        <p><strong>Keep the link private.</strong> Anyone with it can see your schedule. Your calendar app controls refresh times and alerts, and may keep older events.</p>
        <details>
          <summary>Add to your calendar</summary>
          <p><strong>Google Calendar</strong> · On the web, choose Other calendars → + → From URL.</p>
          <p><strong>Apple Calendar</strong> · On Mac, choose File → New Calendar Subscription.</p>
          <p><strong>Outlook</strong> · On the web, choose Add calendar → Subscribe from web.</p>
        </details>
        <div role="status">{demo ? 'Preview only. Demo tasks stay in SalesDrone.' :
          busy ? 'Updating your link…' : message || (!status ? 'Checking your link…' :
            !status.enabled ? 'Subscriptions are paused.' : status.active ? 'Your link is active.' : 'No active link.')}</div>
        {confirm && <p>Stop the old link from refreshing{confirm === 'rotate' ? ' and create a new one' : ''}? Remove the old calendar in your app.</p>}
        <div className="form-footer">
          <button type="button" className="button" disabled={busy} onClick={confirm ? () => setConfirm(undefined) : close}>{confirm ? 'Cancel' : 'Close'}</button>
          {confirm ? <button type="button" className="button primary" onClick={() => void change(confirm)}>
            {confirm === 'rotate' ? 'Confirm replacement' : 'Confirm revocation'}</button> : <>
            {status?.active && <button type="button" className="button" disabled={busy} onClick={() => setConfirm('revoke')}>Revoke</button>}
            {status?.enabled && !canCopy && <button type="button" className="button primary" disabled={busy}
              onClick={() => status.active ? setConfirm('rotate') : void change('create')}>
              {status.active ? 'Replace link' : 'Create private link'}</button>}
            {canCopy && <button type="button" className="button primary" onClick={() => void copy()}>Copy private link</button>}
          </>}
        </div>
      </div>
    </Modal>
  </>;
}
