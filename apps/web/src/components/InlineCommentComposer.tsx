import { errorMessage } from '../lib/error-message';
import { useEffect, useRef, useState } from 'react';
import { ErrorMessage, SaveButton } from './UI';
import { commentAttempt } from '../lib/comment-attempt';
export default function InlineCommentComposer({
  leadId,
  version,
  request,
  onSaved,
  disabled = false,
}: {
  leadId: string;
  version: number;
  request: (p: string, m: string, b: unknown, k: string) => Promise<any>;
  onSaved: (activityId?: string) => Promise<void>;
  disabled?: boolean;
}) {
  const [notes, setNotes] = useState(''),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [message, setMessage] = useState('');
  const alive = useRef(true),
    lock = useRef(false),
    attempt = useRef<ReturnType<typeof commentAttempt> | null>(null);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  async function post(e: React.FormEvent) {
    e.preventDefault();
    if (lock.current || disabled) return;
    setError('');
    setMessage('');
    let write;
    try {
      write = commentAttempt(attempt.current, notes, version);
    } catch (e) {
      setError(errorMessage(e));
      return;
    }
    attempt.current = write;
    lock.current = true;
    setBusy(true);
    let saved = false;
    try {
      const result = await request(
        '/leads/' + encodeURIComponent(leadId) + '/activities',
        'POST',
        {
          type: 'note',
          notes: write.notes,
          expectedVersion: write.expectedVersion,
        },
        write.key,
      );
      saved = true;
      if (!alive.current) return;
      attempt.current = null;
      setNotes('');
      await onSaved(result?.activity?.id);
      if (alive.current) setMessage('Comment posted.');
    } catch (e) {
      if (alive.current) {
        const code = e && typeof e === 'object' && 'code' in e && typeof e.code === 'string'
          ? e.code
          : '';
        if (
          !saved &&
          ['CONFLICT', 'VERSION_CONFLICT', 'STALE_VERSION'].includes(code)
        ) {
          attempt.current = null;
          try {
            await onSaved();
          } catch {
            if (alive.current) {
              setError('The lead changed and the timeline could not refresh. Refresh the workspace before trying again.');
            }
            return;
          }
        }
        if (!alive.current) return;
        setError(
          saved
            ? 'Comment posted, but the timeline could not refresh. Refresh the workspace to see it.'
            : errorMessage(e),
        );
      }
    } finally {
      lock.current = false;
      if (alive.current) setBusy(false);
    }
  }
  return (
    <form className="inline-comment-composer" onSubmit={post} aria-busy={busy}>
      <label htmlFor="lead-inline-comment">Write a comment</label>
      <textarea
        id="lead-inline-comment"
        name="notes"
        rows={4}
        maxLength={4000}
        value={notes}
        readOnly={busy}
        disabled={disabled}
        onChange={(e) => {
          setNotes(e.target.value);
          setMessage('');
        }}
        placeholder="Add context or a next step, e.g. call next Tuesday at 10 am."
        aria-describedby="inline-comment-help"
      />
      <p className="field-hint" id="inline-comment-help">
        Dated follow-ups are checked for automatic reminders.
      </p>
      <ErrorMessage error={error} />
      <div className="composer-footer">
        <span className="composer-status" role="status">{message}</span>
        {!message && <span>{notes.length.toLocaleString()} / 4,000</span>}
        <SaveButton
          busy={busy}
          disabled={disabled || !notes.trim()}
          busyLabel="Posting…"
          label="Post comment"
        />
      </div>
    </form>
  );
}
