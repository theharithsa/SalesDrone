import { downloadFileBytes } from '../lib/api';
import { DemoPhotos, LeadAppearance } from './LeadAppearance';
import { useContext, useEffect, useRef, useState, type FormEvent, type RefObject } from 'react';
import { Camera, UserRound } from 'lucide-react';
import { avatarCatalog, avatarCatalogVersion, avatarForLead } from '../lib/lead-avatars';
import type { AvatarChange } from '../lib/lead-avatar-mutation';
import type { Lead } from '../lib/types';
import LeadFiles, { type PhotoUpload } from '../features/LeadFiles';
import { ErrorMessage, Modal, SaveButton } from './UI';

const previews = import.meta.glob<string>('../assets/lead-avatars/previews/*.webp', {
  eager: true,
  import: 'default',
  query: '?inline',
});
const images = new Map<string, Promise<boolean>>();

function loadImage(key: string, url: string) {
  const current = images.get(key);
  if (current) return current;
  const load = new Promise<boolean>((resolve) => {
    const image = new Image();
    image.referrerPolicy = 'no-referrer';
    image.onload = () => resolve(true);
    image.onerror = () => resolve(false);
    image.src = url;
  });
  images.set(key, load);
  void load.then((ok) => {
    if (!ok && images.get(key) === load) images.delete(key);
  });
  return load;
}

function initials(name?: string | null) {
  const parts = name?.trim().split(/\s+/u);
  if (!parts?.[0] || name === 'Unnamed lead') return '';
  const first = (word: string) => Array.from(word.toUpperCase())[0];
  return first(parts[0]) + (parts.length > 1 ? first(parts[parts.length - 1]) : '');
}

function usePhoto(element: RefObject<HTMLElement | null>, path: string, file?: File) {
  const [photo, setPhoto] = useState<{ source: string | File; url: string }>();
  const source = file || path;
  useEffect(() => {
    const node = element.current;
    if (!source || !node) return;
    const controller = new AbortController();
    let url = '';
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((x) => x.isIntersecting)) return;
      observer.disconnect();
      const bytes =
        typeof source === 'string'
          ? downloadFileBytes(source, controller.signal)
          : Promise.resolve(source);
      void bytes
        .then((blob) => {
          if (controller.signal.aborted) return;
          url = URL.createObjectURL(blob.slice(0, blob.size, 'image/jpeg'));
          setPhoto({ source, url });
        })
        .catch(() => {
          if (!controller.signal.aborted) setPhoto(undefined);
        });
    });
    observer.observe(node);
    return () => {
      observer.disconnect();
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [element, source]);
  return photo?.source === source ? photo.url : undefined;
}

export function LeadAvatar({
  leadId,
  name,
  avatarId,
  photoId,
  size = 40,
  sample = false,
}: {
  leadId?: string | null;
  name?: string | null;
  avatarId?: string | null;
  photoId?: string | null;
  size?: number;
  sample?: boolean;
}) {
  const { visible } = useContext(LeadAppearance);
  const { photos } = useContext(DemoPhotos);
  const element = useRef<HTMLSpanElement>(null);
  const path =
    photoId && leadId?.trim()
      ? '/leads/' +
        encodeURIComponent(leadId) +
        '/attachments/' +
        encodeURIComponent(photoId) +
        '/content'
      : '';
  const photo = usePhoto(element, path, !sample && leadId ? photos.get(leadId)?.file : undefined);
  const [failed, setFailed] = useState<string>();
  const displayPhoto = photo !== failed ? photo : undefined;
  const entry = !displayPhoto && visible ? avatarForLead(leadId, avatarId) : null;
  const key = entry ? avatarCatalogVersion + ':' + entry.id : undefined;
  const url = entry?.url;
  const [ready, setReady] = useState<string>();
  useEffect(() => {
    if (!key || !url) return;
    let alive = true;
    const load = () =>
      void loadImage(key, url).then((ok) => {
        if (alive && ok) setReady(key);
      });
    load();
    window.addEventListener('online', load);
    return () => {
      alive = false;
      window.removeEventListener('online', load);
    };
  }, [key, url]);
  if (!leadId?.trim()) return null;
  const preview = entry && previews['../assets/lead-avatars/previews/' + entry.id + '.webp'];
  const remote = ready === key && !!url;
  const src = displayPhoto || (remote ? url : preview);
  return (
    <span
      ref={element}
      className="lead-avatar"
      aria-hidden="true"
      style={{ '--avatar-size': size + 'px' } as React.CSSProperties}
    >
      {src ? (
        <img
          src={src}
          alt=""
          width={size}
          height={size}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={
            displayPhoto
              ? () => setFailed(displayPhoto)
              : remote
                ? () => {
                    if (key) images.delete(key);
                    setReady(undefined);
                  }
                : undefined
          }
        />
      ) : (
        initials(name) || <UserRound size="54%" />
      )}
    </span>
  );
}

export function LeadAvatarEditor({
  lead,
  editable,
  onSave,
  upload,
}: {
  lead: Pick<Lead, 'id' | 'avatarId' | 'photoId' | 'version'> & { name?: string };
  upload?: PhotoUpload;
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
  const attempt = useRef<AvatarChange | null>(null);
  const saving = useRef(false);
  const { visible } = useContext(LeadAppearance);
  const [uploading, setUploading] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const { photos } = useContext(DemoPhotos);
  const hasPhoto = !!lead.photoId || photos.has(lead.id);
  const icons = visible && !hasPhoto && !previewing;
  const canEdit = editable && lead.avatarId !== undefined && !!lead.id?.trim() && (icons || !!upload);
  function choose(next: string | null) {
    if (needsChoice) setVersion(lead.version);
    setChoice(next);
    setNeedsChoice(false);
    setError('');
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    if (saving.current || uploading || !icons || needsChoice || !canEdit) return;
    saving.current = true;
    setBusy(true);
    setError('');
    const previous = attempt.current;
    const intent =
      previous?.avatarId === choice && previous.expectedVersion === version
        ? { ...previous, reconcileFirst: true }
        : { avatarId: choice, expectedVersion: version, key: crypto.randomUUID() };
    attempt.current = intent;
    try {
      const result = await onSave(intent);
      if (result === 'confirmed') {
        attempt.current = null;
        setOpen(false);
      } else {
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
  const portrait = (
    <LeadAvatar
      leadId={lead.id}
      name={lead.name}
      avatarId={lead.avatarId}
      photoId={lead.photoId}
      size={60}
    />
  );
  return (
    <span className="lead-avatar-editor">
      {canEdit ? (
        <button
          ref={trigger}
          type="button"
          className="lead-avatar-pencil"
          aria-haspopup="dialog"
          title="Change lead photo or avatar"
          aria-label="Edit lead avatar"
          onClick={() => {
            setPreviewing(false);
            setChoice(lead.avatarId ?? null);
            setVersion(lead.version);
            setNeedsChoice(false);
            setError('');
            setOpen(true);
          }}
        >
          {portrait}
          <Camera size={14} aria-hidden="true" />
        </button>
      ) : (
        portrait
      )}
      {canEdit && (
        <Modal
          open={open}
          onClose={() => {
            if (!saving.current && !uploading) setOpen(false);
          }}
          title="Lead picture"
          description="Visible to everyone who can view this lead."
          returnFocusRef={trigger}
        >
          <div className="lead-avatar-picker">
            {upload && (
              <LeadFiles
                leadId={lead.id}
                photoId={lead.photoId}
                canEdit
                {...upload}
                photoEditor={{
                  hasPhoto,
                  disabled: busy,
                  onPreview: () => setPreviewing(true),
                  onBusy: setUploading,
                  onDone: () => setOpen(false),
                }}
              />
            )}
            {icons && (
              <form onSubmit={save}>
                <fieldset disabled={busy || uploading}>
                  <legend className="sr-only">Choose a SalesDrone avatar</legend>
                  <div className="lead-avatar-grid">
                    {avatarCatalog.map((entry) => (
                      <label key={entry.id} className="lead-avatar-option" title={entry.label}>
                        <input
                          type="radio"
                          name="lead-avatar"
                          value={entry.id}
                          checked={!needsChoice && choice === entry.id}
                          onChange={() => choose(entry.id)}
                        />
                        <LeadAvatar sample leadId={lead.id} avatarId={entry.id} />
                        <span className="sr-only">{entry.label}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                <ErrorMessage error={error} />
                <div className="lead-avatar-actions">
                  <button
                    type="button"
                    className="button"
                    aria-pressed={!needsChoice && choice === null}
                    disabled={busy || uploading}
                    onClick={() => choose(null)}
                  >
                    Use default
                  </button>
                  <button
                    type="button"
                    className="button"
                    disabled={busy || uploading}
                    onClick={() => setOpen(false)}
                  >
                    Cancel
                  </button>
                  <SaveButton
                    busy={busy}
                    disabled={uploading || needsChoice || (choice === lead.avatarId && !attempt.current)}
                    label="Save avatar"
                  />
                </div>
              </form>
            )}
          </div>
        </Modal>
      )}
    </span>
  );
}
