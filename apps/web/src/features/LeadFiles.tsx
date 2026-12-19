import { prepareLeadPhoto } from '../lib/lead-photo';
import { errorMessage } from '../lib/error-message';
import { DemoPhotos } from '../components/LeadAppearance';
import { useContext, useEffect, useRef, useState } from 'react';
import { FileUp, FileText, Download, Trash2, RefreshCw, ImagePlus, FolderOpen } from 'lucide-react';
import { ErrorMessage, Loading } from '../components/UI';
import { downloadFileBytes, uploadFileBytes } from '../lib/api';
import FILE_TYPES from '../../../../functions/src/attachment-types.json';
const MAX = 8 * 1024 * 1024;
const categories = { document: 'Document', billing: 'Billing', kyc: 'KYC', photo: 'Lead photo' };
type Attachment = {
  category?: keyof typeof categories;
  id: string;
  name: string;
  size: number;
  contentType: string;
  version: number;
  createdAt: string;
  state: string;
};
const size = (n: number) =>
  n < 1024 * 1024 ? `${Math.ceil(n / 1024)} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`;
export type PhotoUpload = {
  onPhotoChanged?: () => void;
  request: (p: string, m?: string, b?: any, k?: string) => Promise<any>;
  demo: boolean;
};
type PhotoEditor = {
  hasPhoto: boolean;
  disabled: boolean;
  onBusy: (value: boolean) => void;
  onPreview: () => void;
  onDone: () => void;
};
export default function LeadFiles({
  leadId,
  photoId,
  onPhotoChanged,
  request,
  demo,
  canEdit,
  photoEditor,
}: PhotoUpload & {
  leadId: string;
  photoId?: string | null;
  canEdit: boolean;
  photoEditor?: PhotoEditor;
}) {
  const { photos, setPhoto } = useContext(DemoPhotos);
  const demoPhoto = demo ? photos.get(leadId) : undefined;
  const [category, setCategory] = useState<keyof typeof categories>(photoEditor ? 'photo' : 'document');
  const [preview, setPreview] = useState<{ file: File; url: string }>();
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview.url);
    },
    [preview],
  );
  const photoOnly = !!photoEditor;
  const [items, setItems] = useState<Attachment[]>([]),
    [cursor, setCursor] = useState<string | null>(null),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [loading, setLoading] = useState(!demo && !photoOnly),
    [progress, setProgress] = useState(0),
    [confirm, setConfirm] = useState<string | null>(null),
    [pending, setPending] = useState<{ file: File; record: Attachment } | null>(null),
    [status, setStatus] = useState('');
  const controller = useRef<AbortController | null>(null),
    alive = useRef(true),
    demoFiles = useRef(new Map<string, File>()),
    input = useRef<HTMLInputElement>(null);
  const base = '/leads/' + encodeURIComponent(leadId) + '/attachments';
  async function load(more = false) {
    if (demo || photoOnly) return;
    setLoading(true);
    setError('');
    try {
      const r = await request(
        base + '?limit=30' + (more && cursor ? '&cursor=' + encodeURIComponent(cursor) : ''),
      );
      if (alive.current) {
        setItems((old) => (more ? [...old, ...r.items] : r.items));
        setCursor(r.nextCursor);
        setPending((current) =>
          current && r.items.some((item: Attachment) => item.id === current.record.id) ? null : current,
        );
      }
    } catch (e) {
      if (alive.current) setError(errorMessage(e));
    } finally {
      if (alive.current) setLoading(false);
    }
  }
  useEffect(() => {
    alive.current = true;
    void load();
    return () => {
      alive.current = false;
      controller.current?.abort();
      demoFiles.current.clear();
    };
  }, [leadId, request, demo, photoOnly]);
  async function upload(file: File, existing?: Attachment) {
    if (!canEdit || busy) return;
    setError('');
    if (input.current) input.current.value = '';
    const ext = file.name.split('.').pop()?.toLowerCase() || '',
      contentType = FILE_TYPES[ext as keyof typeof FILE_TYPES];
    if (!contentType || !file.size || file.size > MAX) {
      setError('Choose a supported photo or document up to 8 MB.');
      return;
    }
    photoEditor?.onBusy(true);
    setBusy(true);
    setProgress(0);
    setStatus('Preparing upload…');
    let record = existing;
    try {
      if (!record && category === 'photo' && file !== preview?.file) {
        file = await prepareLeadPhoto(file);
        if (!alive.current) return;
        if (photoEditor) {
          photoEditor.onPreview();
          setPreview({ file, url: URL.createObjectURL(file) });
          setStatus('');
          return;
        }
      }
      if (!alive.current) return;
      if (!record)
        record = demo
          ? {
              id: crypto.randomUUID(),
              name: file.name,
              category,
              size: file.size,
              contentType,
              version: 1,
              state: 'Pending',
              createdAt: new Date().toISOString(),
            }
          : await request(
              base,
              'POST',
              {
                name: file.name,
                size: file.size,
                category,
                contentType: category === 'photo' ? 'image/jpeg' : contentType,
              },
              crypto.randomUUID(),
            );
      if (!alive.current) return;
      if (!record) throw Error('Could not start the upload. Try again.');
      setPending({ file, record });
      setStatus('Uploading file…');
      controller.current = new AbortController();
      let ready: Attachment;
      if (demo) {
        if (category === 'photo') {
          setPhoto(leadId, { id: record.id, file, createdAt: record.createdAt });
        } else demoFiles.current.set(record.id, file);
        ready = { ...record, state: 'Ready', version: 2 };
        setProgress(100);
      } else
        ready = await uploadFileBytes<Attachment>(
          base + '/' + record.id + '/content',
          file,
          (value) => {
            if (alive.current) setProgress(value);
          },
          controller.current.signal,
        );
      if (!alive.current) return;
      if (
        ready.state !== 'Ready' ||
        ready.id !== record.id ||
        (category === 'photo' && ready.category !== 'photo')
      )
        throw Error('Upload not confirmed. Retry this file.');
      if (!(demo && category === 'photo'))
        setItems((old) => [ready, ...old.filter((x) => x.id !== ready.id)]);
      setPending(null);
      if (ready.category === 'photo' && ready.state === 'Ready') {
        if (!demo) onPhotoChanged?.();
        photoEditor?.onDone();
      }
      setStatus('File uploaded.');
    } catch (e) {
      if (alive.current) {
        setError(
          (e as Error).name === 'AbortError'
            ? 'Upload cancelled. You can retry or discard this pending upload.'
            : errorMessage(e),
        );
        setStatus('Upload not completed.');
      }
    } finally {
      if (alive.current) {
        setBusy(false);
        photoEditor?.onBusy(false);
      }
    }
  }
  async function download(item: Attachment) {
    setError('');
    setBusy(true);
    try {
      const blob = demo
        ? demoPhoto?.id === item.id
          ? demoPhoto.file
          : demoFiles.current.get(item.id)
        : await downloadFileBytes(base + '/' + item.id + '/content');
      if (!blob) throw Error('Demo file is unavailable after leaving this page.');
      if (!alive.current) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = item.name;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setStatus('Download started.');
    } catch (e) {
      if (alive.current) setError(errorMessage(e));
    } finally {
      if (alive.current) setBusy(false);
    }
  }
  async function remove(item: Attachment) {
    setBusy(true);
    setError('');
    try {
      if (!demo)
        await request(base + '/' + item.id, 'DELETE', {
          expectedVersion: item.version,
        });
      if (!alive.current) return;
      if (demoPhoto?.id === item.id) setPhoto(leadId);
      demoFiles.current.delete(item.id);
      setItems((old) => old.filter((x) => x.id !== item.id));
      if (pending?.record.id === item.id) setPending(null);
      setConfirm(null);
      if (item.id === photoId) onPhotoChanged?.();
      setStatus('File removed.');
    } catch (e) {
      if (alive.current) setError(errorMessage(e));
    } finally {
      if (alive.current) setBusy(false);
    }
  }
  const uploadInput = (
    <input
      ref={input}
      type="file"
      hidden
      aria-label={photoOnly ? 'Choose lead photo' : 'Upload lead attachment'}
      accept={
        category === 'photo'
          ? '.jpg,.jpeg,.webp,.png'
          : Object.keys(FILE_TYPES)
              .map((x) => '.' + x)
              .join(',')
      }
      disabled={busy || loading || !!pending || photoEditor?.disabled}
      onChange={(e) => {
        const file = e.target.files?.[0];
        if (file) void upload(file);
      }}
    />
  );
  const feedback = (
    <>
      <ErrorMessage error={error} />
      <p role="status" className="field-hint">
        {status}
      </p>
      {busy && pending && (
        <div className="file-progress">
          <progress max={100} value={progress} aria-label="File upload progress" />
          <span>{progress === 100 ? 'Finishing…' : progress + '%'}</span>
          <button className="button" onClick={() => controller.current?.abort()}>
            Cancel upload
          </button>
        </div>
      )}
      {!busy && pending && (
        <div className="pending-file">
          <span>Unfinished upload: {pending.file.name}</span>
          <button className="button" onClick={() => upload(pending.file, pending.record)}>
            Retry upload
          </button>
          <button className="button danger-button" onClick={() => remove(pending.record)}>
            Discard pending upload
          </button>
        </div>
      )}
    </>
  );
  if (photoEditor)
    return (
      <div className="lead-photo-upload">
        {preview && <img width="72" height="72" src={preview.url} alt="Square crop preview" />}
        <div>
          {uploadInput}
          <div className="photo-actions">
            <button
              type="button"
              className={preview ? 'button' : 'button primary'}
              disabled={busy || !!pending || photoEditor.disabled}
              onClick={() => input.current?.click()}
            >
              <ImagePlus size={16} />
              {preview ? 'Choose another' : photoEditor.hasPhoto ? 'Replace photo' : 'Upload photo'}
            </button>
            {preview && !pending && (
              <button
                type="button"
                className="button primary"
                disabled={busy || photoEditor.disabled}
                onClick={() => void upload(preview.file)}
              >
                Save photo
              </button>
            )}
          </div>
          <p className="field-hint">JPEG, PNG or WebP up to 8 MB. Cropped to a square.</p>
          {photoEditor.hasPhoto && (
            <p className="field-hint">Manage saved photos in Lead activity → Files.</p>
          )}
          {demo && <p className="field-hint">This photo stays in the demo until you leave.</p>}
        </div>
        {feedback}
      </div>
    );
  const files: Attachment[] = demoPhoto
    ? [
        {
          id: demoPhoto.id,
          category: 'photo',
          name: demoPhoto.file.name,
          size: demoPhoto.file.size,
          createdAt: demoPhoto.createdAt,
          contentType: demoPhoto.file.type,
          version: 2,
          state: 'Ready',
        },
        ...items,
      ]
    : items;
  return (
    <section className="lead-files">
      <div className="lead-files-heading">
        <div className="files-title">
          <h3>Lead files</h3>
          {!demo && (
            <button
              type="button"
              className="icon-button"
              aria-label="Refresh files"
              title="Refresh files"
              disabled={busy || loading}
              onClick={() => load()}
            >
              <RefreshCw size={16} />
            </button>
          )}
        </div>
        {canEdit && (
          <div className="files-actions">
            <select
              aria-label="File type"
              value={category}
              disabled={busy || !!pending}
              onChange={(e) => setCategory(e.target.value as keyof typeof categories)}
            >
              {Object.entries(categories).map(([id, label]) => (
                <option value={id} key={id}>
                  {label}
                </option>
              ))}
            </select>
            {uploadInput}
            <button
              className="button primary"
              type="button"
              disabled={busy || loading || !!pending}
              onClick={() => input.current?.click()}
            >
              <FileUp size={16} />
              Upload file
            </button>
          </div>
        )}
      </div>
      <p className="field-hint">
        Everyone with access to this lead can view these files.
        {canEdit && ' Up to 50 files, 8 MB each.'}
        {category === 'photo' && ' The centre square becomes the lead photo.'}
      </p>
      {demo && <p className="field-hint">Demo files stay in memory and are never uploaded.</p>}
      {feedback}
      {loading && <Loading label="Loading lead files…" />}
      {!files.length && !busy && !loading && !error && (
        <div className="files-empty">
          <FolderOpen size={24} aria-hidden="true" />
          <strong>No files yet</strong>
          {canEdit && <span>Upload a photo, PDF, Office document, text or CSV file.</span>}
        </div>
      )}
      <ul className="lead-file-list">
        {files.map((item) => (
          <li key={item.id}>
            <FileText size={20} aria-hidden="true" />
            <div className="file-description">
              <strong>{item.name}</strong>
              <span>
                {item.id === (demoPhoto?.id ?? photoId)
                  ? 'Active lead photo'
                  : categories[item.category || 'document']}{' '}
                · {size(item.size)} · {new Date(item.createdAt).toLocaleDateString()}
              </span>
            </div>
            <div className="file-actions">
              <button className="button" disabled={busy} onClick={() => download(item)}>
                <Download size={16} />
                Download
              </button>
              {canEdit && (
                <button
                  className="button danger-button"
                  disabled={busy}
                  onClick={() => setConfirm(item.id)}
                >
                  <Trash2 size={16} />
                  Remove
                </button>
              )}
            </div>
            {confirm === item.id && (
              <div className="file-remove-confirm" role="group" aria-label="Confirm file removal">
                <p>Remove this file from the lead? It will no longer be available in SalesDrone.</p>
                <button className="button danger-button" disabled={busy} onClick={() => remove(item)}>
                  Confirm removal
                </button>
                <button className="button" disabled={busy} onClick={() => setConfirm(null)}>
                  Keep file
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
      {cursor && (
        <button className="button" disabled={busy || loading} onClick={() => load(true)}>
          Load more files
        </button>
      )}
    </section>
  );
}
