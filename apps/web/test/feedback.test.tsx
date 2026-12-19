import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import InlineCommentComposer from '../src/components/InlineCommentComposer';
import { useFeedMotion } from '../src/lib/use-feed-motion';

const original = Element.prototype.animate;
afterEach(() => {
  Element.prototype.animate = original;
  vi.restoreAllMocks();
  delete document.documentElement.dataset.readingMode;
});

it('animates only an acknowledged row once and cancels when motion preferences change', () => {
  const cancel = vi.fn();
  const animate = vi.fn(() => ({ cancel }));
  Element.prototype.animate = animate as unknown as typeof original;
  const media = new EventTarget();
  const preference = Object.assign(media, { matches: false });
  vi.spyOn(window, 'matchMedia').mockReturnValue(preference as unknown as MediaQueryList);
  let confirm: (id: string) => void = () => {};
  function Feed({ ids }: { ids: string[] }) {
    const motion = useFeedMotion(ids);
    confirm = motion.confirm;
    return <ol ref={motion.list}>{ids.map(id => <li key={id}>{id}</li>)}</ol>;
  }
  const { rerender } = render(<Feed ids={['old']} />);
  confirm('missing');
  rerender(<Feed ids={['old']} />);
  expect(animate).not.toHaveBeenCalled();
  confirm('new');
  rerender(<Feed ids={['old', 'new']} />);
  rerender(<Feed ids={['old', 'new']} />);
  expect(animate).toHaveBeenCalledTimes(2);
  expect(animate.mock.contexts).toEqual([screen.getByText('new'), screen.getByText('new')]);
  preference.matches = true;
  media.dispatchEvent(new Event('change'));
  expect(cancel).toHaveBeenCalledTimes(2);
  confirm('other');
  rerender(<Feed ids={['other', 'old', 'new']} />);
  preference.matches = false;
  document.documentElement.dataset.readingMode = 'book';
  confirm('other');
  rerender(<Feed ids={['other', 'old', 'new']} />);
  expect(animate).toHaveBeenCalledTimes(2);
});

it('locks submission, keeps a failed draft and retry key, and distinguishes a confirmed write from a failed refresh', async () => {
  let reject!: (cause: Error) => void;
  const request = vi.fn().mockImplementationOnce(() => new Promise((_, fail) => { reject = fail; }))
    .mockResolvedValueOnce({ activity: { id: 'confirmed' } });
  const onSaved = vi.fn().mockRejectedValue(new Error('refresh'));
  render(<InlineCommentComposer leadId="demo" version={2} request={request} onSaved={onSaved} />);
  const draft = screen.getByRole('textbox');
  const submit = screen.getByRole('button', { name: 'Post comment' });
  fireEvent.change(draft, { target: { value: 'Ready for review' } });
  fireEvent.click(submit);
  fireEvent.submit(draft.closest('form')!);
  expect(screen.getByRole('button', { name: 'Posting…' })).toBeDisabled();
  expect(request).toHaveBeenCalledTimes(1);
  reject(new Error('offline'));
  await waitFor(() => expect(submit).toBeEnabled());
  expect(draft).toHaveValue('Ready for review');
  expect(onSaved).not.toHaveBeenCalled();
  fireEvent.click(submit);
  await screen.findByText(/Comment posted, but the timeline could not refresh/);
  expect(request.mock.calls[0][3]).toBe(request.mock.calls[1][3]);
  expect(onSaved).toHaveBeenCalledWith('confirmed');
  expect(draft).toHaveValue('');
  expect(submit).toBeDisabled();
});
