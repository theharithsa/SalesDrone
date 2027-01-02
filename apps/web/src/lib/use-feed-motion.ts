import { useLayoutEffect, useMemo, useRef } from 'react';

const ease = 'cubic-bezier(.18,.8,.25,1)';

/** Only the entry acknowledged by a write can introduce motion. Keep IDs off the DOM. */
export function useFeedMotion(keys: readonly string[], prepend = true) {
  const list = useRef<HTMLOListElement>(null);
  const pending = useRef<string | undefined>(undefined);
  const running = useRef<Animation[]>([]);

  useLayoutEffect(() => {
    const stop = () => {
      running.current.forEach(animation => animation.cancel());
      running.current = [];
    };
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    media?.addEventListener?.('change', stop);
    return () => {
      media?.removeEventListener?.('change', stop);
      stop();
    };
  }, []);

  useLayoutEffect(() => {
    const key = pending.current;
    if (!key) return;
    pending.current = undefined;
    const feed = list.current;
    const index = keys.indexOf(key);
    const item = feed?.children[index];
    if (!feed || !(item instanceof HTMLElement) || !item.animate ||
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
        document.documentElement.dataset.readingMode === 'book') return;

    running.current.forEach(animation => animation.cancel());
    // Use unscaled offsets so a non-default display scale is applied exactly once.
    // Limit work to nearby rows. No scrolling, cloned content or layout writes.
    const next = feed.children[index + 1] as HTMLElement | undefined;
    const delta = next ? Math.min(120, next.offsetTop - item.offsetTop) : 0;
    const displaced: Element[] = [];
    if (prepend && delta > 0) {
      for (let row = item.nextElementSibling; row && displaced.length < 8; row = row.nextElementSibling) {
        displaced.push(row);
      }
    }
    running.current = displaced.map(row => row.animate(
      [{ transform: `translateY(-${delta}px)` }, { transform: 'none' }],
      { duration: 210, easing: ease },
    ));
    running.current.push(item.animate([
      { opacity: 0, transform: `translateY(${prepend ? -6 : 6}px)` },
      { opacity: 1, transform: 'none' },
    ], { duration: 200, easing: ease }), item.animate([
      { backgroundColor: 'var(--accent-soft)', offset: 0 },
      { backgroundColor: 'var(--accent-soft)', offset: .68 },
      { backgroundColor: 'transparent' },
    ], { duration: 880, easing: 'linear' }));
  });

  return useMemo(() => ({ list, confirm: (key?: string) => { pending.current = key; } }), []);
}
