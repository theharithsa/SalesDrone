import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { animate } from 'motion/mini';

// The pressed/selected button owns the final position, even without animation.
export default function SelectionStrip({ value, children, ...props }: {
  value: string;
  className: string;
  role: 'group' | 'tablist';
  'aria-label': string;
  children: ReactNode;
}) {
  const strip = useRef<HTMLDivElement>(null);
  const previous = useRef<HTMLSpanElement | null>(null);
  const running = useRef<ReturnType<typeof animate> | null>(null);

  useLayoutEffect(() => {
    const next = strip.current?.querySelector<HTMLSpanElement>(
      ':is([aria-selected=true], [aria-pressed=true]) > .selection-ink',
    ) ?? null;
    const last = previous.current;
    previous.current = next;
    // Read the in-flight position before cancelling so rapid key presses stay continuous.
    const from = last?.getBoundingClientRect();
    running.current?.cancel();
    running.current = null;
    if (!next || !from?.width || !next.offsetWidth || !next.animate ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const to = next.getBoundingClientRect();
    if (!to.width || Math.abs(to.top - from.top) > 1) return;
    const zoom = to.width / next.offsetWidth;
    const delta = (from.left - to.left) / zoom;
    running.current = animate(next, {
      transform: [`translateX(${delta}px) scaleX(${from.width / to.width})`, 'none'],
    }, { duration: 0.16, ease: [0.2, 0, 0, 1] });
  }, [value]);

  useLayoutEffect(() => () => {
    running.current?.cancel();
    previous.current = null;
  }, []);

  return <div ref={strip} {...props}>{children}</div>;
}
