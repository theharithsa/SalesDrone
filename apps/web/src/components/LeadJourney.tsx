import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { animate } from 'motion/mini';
import { ArrowRight } from 'lucide-react';
import { Lead, Entity, displayDate } from '../lib/types';
import { ErrorMessage, Loading } from './UI';
export default function LeadJourney({
  lead,
  stages,
  request,
  timezone,
  demo,
}: {
  lead: Lead;
  stages: string[];
  request: (p: string) => Promise<any>;
  timezone: string;
  demo: boolean;
}) {
  const [items, setItems] = useState<Entity[]>([]),
    [cursor, setCursor] = useState<string | null>(null),
    [complete, setComplete] = useState(false),
    [busy, setBusy] = useState(!demo),
    [error, setError] = useState('');
  useEffect(() => {
    let alive = true;
    setItems([]);
    setCursor(null);
    setComplete(false);
    setError('');
    if (demo) return;
    setBusy(true);
    request('/leads/' + lead.id + '/journey?limit=10')
      .then((r) => {
        if (alive) {
          setItems(r.items);
          setCursor(r.nextCursor);
          setComplete(r.historyComplete);
        }
      })
      .catch((e) => {
        if (alive) setError(e.message);
      })
      .finally(() => {
        if (alive) setBusy(false);
      });
    return () => {
      alive = false;
    };
  }, [lead.id, lead.version, request, demo]);
  async function more() {
    if (!cursor) return;
    setBusy(true);
    try {
      const r = await request(
        '/leads/' +
          lead.id +
          '/journey?limit=10&cursor=' +
          encodeURIComponent(cursor),
      );
      setItems((old) => [...old, ...r.items]);
      setCursor(r.nextCursor);
      setComplete((old) => old || r.historyComplete);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const marker = useRef<HTMLSpanElement>(null);
  const lastStage = useRef(lead.stage);
  useLayoutEffect(() => {
    const changed = lastStage.current !== lead.stage;
    lastStage.current = lead.stage;
    const dot = marker.current;
    if (!changed || !dot?.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // Highlight only the confirmed destination. Skipped stages may never have been visited.
    const pulse = animate(dot, { transform: ['scale(1.4)', 'none'] },
      { duration: 0.24, ease: [0.2, 0, 0, 1] });
    return () => pulse.cancel();
  }, [lead.stage]);

  const labels = [...new Set([...stages, lead.stage])];
  return (
    <section className="detail-section lead-journey">
      <ol
        className="lead-stage-path"
        tabIndex={0}
        aria-label="Configured sales stages"
      >
        {labels.map((label) => (
          <li
            key={label}
            className={label === lead.stage ? 'current-stage' : ''}
            aria-current={label === lead.stage ? 'step' : undefined}
          >
            <span ref={label === lead.stage ? marker : null} />
            {label}
          </li>
        ))}
      </ol>
      <div className="journey-options">
        <details className="journey-explanation">
          <summary>About this journey</summary>
          <p className="field-hint">
            Stages show your workspace path. Only the recorded changes below
            confirm where this lead has been.
          </p>
        </details>
        <details className="journey-history">
          <summary>
            Recorded stage changes{' '}
            {items.length ? `(${items.length}${cursor ? '+' : ''})` : ''}
          </summary>
          {items.map((item) => (
            <div key={item.id}>
              <strong>
                {item.from || 'Created'} <ArrowRight size={12} /> {item.to}
              </strong>
              <time dateTime={item.createdAt}>
                {displayDate(item.createdAt, timezone)}
              </time>
            </div>
          ))}
          {busy ? <Loading label="Loading stage history…" /> : null}
          {!complete && !busy ? (
            <p className="field-hint">
              {demo
                ? 'Demo stages are illustrative; no stage history is fabricated.'
                : 'Earlier stage history is unavailable for this lead. Recording starts with changes made after this feature was introduced.'}
            </p>
          ) : null}
          {cursor ? (
            <button
              className="text-button"
              disabled={busy}
              onClick={() => void more()}
            >
              Earlier changes
            </button>
          ) : null}
        </details>
      </div>
      <ErrorMessage error={error} />
    </section>
  );
}
