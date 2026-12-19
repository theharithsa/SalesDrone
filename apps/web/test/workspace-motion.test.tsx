import { afterEach, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { animate } from 'motion/mini';
import SelectionStrip from '../src/components/SelectionStrip';
import LeadJourney from '../src/components/LeadJourney';
import type { Lead } from '../src/lib/types';

const cancel = vi.hoisted(() => vi.fn());
vi.mock('motion/mini', () => ({ animate: vi.fn(() => ({ cancel })) }));

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

function tabs(value: string) {
  return <SelectionStrip className="task-state-tabs" value={value} role="group" aria-label="Task status">
    {['Pending', 'Completed'].map(state => <button key={state} aria-pressed={state === value}>
      {state}<span className="selection-ink" aria-hidden="true" />
    </button>)}
  </SelectionStrip>;
}

it('moves only the underline, compensates for zoom and cancels on reduced motion', () => {
  const media = { matches: false };
  vi.stubGlobal('matchMedia', () => media);
  const view = render(tabs('Pending'));
  const markers = view.container.querySelectorAll('.selection-ink');
  markers.forEach((marker, i) => {
    Object.defineProperties(marker, {
      animate: { value: vi.fn() },
      offsetWidth: { value: i ? 80 : 40 },
      getBoundingClientRect: { value: () => new DOMRect(100 * i, 20, i ? 100 : 50, 2) },
    });
  });
  expect(animate).not.toHaveBeenCalled();
  view.rerender(tabs('Completed'));
  expect(animate).toHaveBeenCalledWith(markers[1], {
    transform: ['translateX(-80px) scaleX(0.5)', 'none'],
  }, expect.objectContaining({duration: 0.16}));
  media.matches = true;
  view.rerender(tabs('Pending'));
  expect(cancel).toHaveBeenCalledOnce();
  expect(animate).toHaveBeenCalledOnce();
  expect(screen.getByRole('button', { pressed: true })).toHaveTextContent('Pending');
});

it('pulses only a newly selected stage, without requesting extra history', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  const request = vi.fn();
  const journey = (stage: string, version: number) => <LeadJourney
    lead={{ id: 'sample', stage, version } as Lead}
    stages={['New','Working','Won']} timezone="UTC" request={request} demo />;
  const view = render(journey('New', 1));
  const dot = screen.getByText('Won').querySelector('span')!;
  Object.defineProperty(dot, 'animate', {value: vi.fn()});
  view.rerender(journey('New', 2));
  expect(animate).not.toHaveBeenCalled();
  view.rerender(journey('Won', 3));
  expect(animate).toHaveBeenCalledOnce();
  expect(vi.mocked(animate).mock.calls[0][0]).toBe(dot);
  expect(request).not.toHaveBeenCalled();
  view.unmount();
  expect(cancel).toHaveBeenCalledOnce();
});
