import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Pencil } from 'lucide-react';
import { avatarCatalog, avatarCatalogVersion, avatarForLead } from '../lib/lead-avatars';
import type { AvatarChange } from '../lib/lead-avatar-mutation';
import type { Lead } from '../lib/types';
import { ErrorMessage, Modal, SaveButton } from './UI';

const previews = import.meta.glob<string>('../assets/lead-avatars/previews/*.webp', {
  eager: true, import: 'default', query: '?inline',
});
const images = new Map<string, Promise<boolean>>();

function loadImage(key: string, url: string) {
  const current = images.get(key);
  if (current) return current;
  const load = new Promise<boolean>(resolve => {
    const image = new Image();
    image.referrerPolicy = 'no-referrer';
    image.onload = () => resolve(true);
    image.onerror = () => resolve(false);
    image.src = url;
  });
  images.set(key, load);
  void load.then(ok => {
    if (!ok && images.get(key) === load) images.delete(key);
  });
  return load;
}

export function LeadAvatar({ leadId, avatarId, size = 40 }: {
  leadId?: string | null;
  avatarId?: string | null;
  size?: number;
}) {
  const entry = avatarForLead(leadId, avatarId);
  const key = entry ? avatarCatalogVersion + ':' + entry.id : undefined;
  const url = entry?.url;
  const [ready, setReady] = useState<string>();
  useEffect(() => {
    if (!key || !url) return;
    let alive = true;
    const load = () => void loadImage(key, url).then(ok => {
      if (alive && ok) setReady(key);
    });
    load();
    window.addEventListener('online', load);
    return () => {
      alive = false;
      window.removeEventListener('online', load);
    };
  }, [key, url]);
  if (!entry) return null;
  const preview = previews['../assets/lead-avatars/previews/' + entry.id + '.webp'];
  const remote = ready === key;
  return (
    <img className="lead-avatar" src={remote ? url : preview} alt=""
      width={size} height={size} decoding="async" referrerPolicy="no-referrer"
      onError={remote ? () => { if (key) images.delete(key); setReady(undefined); } : undefined} />
  );
}

export function LeadAvatarEditor({ lead, editable, onSave }: {
  lead: Pick<Lead, 'id' | 'avatarId' | 'version'>;
  editable: boolean;
  onSave: (change: AvatarChange) => Promise<'confirmed' | 'conflict'>;
}) {
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState<string | null>(null);
  const [version, setVersion] = useState(lead.version);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [needsChoice, setNeedsChoice] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const initialFocus = useRef<HTMLButtonElement>(null);
  const attempt = useRef<AvatarChange | null>(null);
  const saving = useRef(false);
  const canEdit = editable && lead.avatarId !== undefined && !!lead.id?.trim();
  function choose(next: string | null) {
    if (needsChoice) setVersion(lead.version);
    setChoice(next);
    setNeedsChoice(false);
    setError('');
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    if (saving.current || needsChoice || !canEdit) return;
    saving.current = true;
    setBusy(true);
    setError('');
    const previous = attempt.current;
    const intent = previous?.avatarId === choice && previous.expectedVersion === version
      ? { ...previous, reconcileFirst: true }
      : { avatarId: choice, expectedVersion: version, key: crypto.randomUUID() };
    attempt.current = intent;
    try {
      const result = await onSave(intent);
      if (result === 'confirmed') {
        attempt.current = null;
        setOpen(false);
      }
      else {
        attempt.current = null;
        setNeedsChoice(true);
        setError('This lead changed. Choose an avatar again to save.');
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save the avatar.');
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }
  return (
    <span className="lead-avatar-editor">
      <LeadAvatar leadId={lead.id} avatarId={lead.avatarId} size={60} />
      {canEdit && <button ref={trigger} type="button" className="icon-button lead-avatar-pencil"
        aria-label="Edit lead avatar" onClick={() => {
          setChoice(lead.avatarId ?? null);
          setVersion(lead.version);
          setNeedsChoice(false);
          setError('');
          setOpen(true);
        }}>
        <Pencil size={16} aria-hidden="true" />
      </button>}
      {canEdit && <Modal open={open} onClose={() => { if (!saving.current) setOpen(false); }}
        title="Lead avatar" description="Choose the icon everyone with access to this lead will see."
        initialFocusRef={initialFocus} returnFocusRef={trigger}>
        <form onSubmit={save} className="lead-avatar-picker">
          <fieldset disabled={busy}>
            <legend className="sr-only">Choose a SalesDrone avatar</legend>
            <div className="lead-avatar-grid">
              {avatarCatalog.map(entry => (
                <label key={entry.id} className="lead-avatar-option" title={entry.label}>
                  <input type="radio" name="lead-avatar" value={entry.id}
                    checked={!needsChoice && choice === entry.id} onChange={() => choose(entry.id)} />
                  <LeadAvatar leadId={lead.id} avatarId={entry.id} />
                  <span className="sr-only">{entry.label}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <ErrorMessage error={error} />
          <div className="lead-avatar-actions">
            <button ref={initialFocus} type="button" className="button"
              aria-pressed={!needsChoice && choice === null} disabled={busy}
              onClick={() => choose(null)}>Use default</button>
            <button type="button" className="button" disabled={busy}
              onClick={() => setOpen(false)}>Cancel</button>
            <SaveButton busy={busy} disabled={needsChoice || (choice === lead.avatarId && !attempt.current)}
              label="Save avatar" />
          </div>
        </form>
      </Modal>}
    </span>
  );
}
