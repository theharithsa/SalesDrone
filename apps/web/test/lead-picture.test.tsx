import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { LeadAppearanceProvider, LeadAppearanceSwitch } from '../src/components/LeadAppearance';
import { LeadAvatar, LeadAvatarEditor } from '../src/components/LeadAvatar';
import LeadFiles from '../src/features/LeadFiles';
import { downloadFileBytes, uploadFileBytes } from '../src/lib/api';

vi.mock('../src/lib/api', () => ({ downloadFileBytes: vi.fn(), uploadFileBytes: vi.fn() }));
vi.mock('../src/lib/lead-photo', () => ({
  prepareLeadPhoto: async () => new File(['jpg'], 'lead-photo.jpg', { type: 'image/jpeg' }),
}));

const lead = { id: 'fixture', name: 'Alex René Li', version: 3, avatarId: null };
const toggle = () => fireEvent.click(screen.getByRole('switch'));
function fixture(editable = true, photoId?: string) {
  const request = vi.fn().mockResolvedValue({ id: 'new', state: 'Pending' });
  const onPhotoChanged = vi.fn();
  const rendered = render(
    <LeadAppearanceProvider owner="test">
      <LeadAppearanceSwitch />
      <LeadAvatarEditor
        lead={{ ...lead, photoId }}
        editable={editable}
        onSave={vi.fn()}
        upload={{ request, demo: false, onPhotoChanged }}
      />
    </LeadAppearanceProvider>,
  );
  return { ...rendered, request, onPhotoChanged };
}
afterEach(() => {
  localStorage.removeItem('salesdrone.leadAvatars.test');
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

test('illustrations off shows initials without exposing edits or drawing a missing ID', () => {
  const { container } = fixture(false);
  toggle();
  expect(container.querySelector('.lead-avatar')?.textContent).toBe('AL');
  expect(screen.queryByRole('button')).toBeNull();
  const { container: empty } = render(<LeadAvatar leadId=" " name="A" photoId="photo" />);
  expect(empty.childElementCount).toBe(0);
});

test('a photo stays visible when changing the fallback, without another private read', async () => {
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(private notify: (entries: { isIntersecting: boolean }[]) => void) {}
      observe() {
        this.notify([{ isIntersecting: true }]);
      }
      disconnect() {}
    },
  );
  const revokeObjectURL = vi.fn();
  vi.stubGlobal('URL', { createObjectURL: () => 'blob:portrait', revokeObjectURL });
  vi.mocked(downloadFileBytes).mockResolvedValue(new Blob(['jpg']));
  const { container, unmount } = fixture(true, 'current');
  toggle();
  await waitFor(() => expect(container.querySelector('img')?.src).toBe('blob:portrait'));
  toggle();
  expect(container.querySelector('img')?.src).toBe('blob:portrait');
  expect(downloadFileBytes).toHaveBeenCalledTimes(1);
  fireEvent.click(container.querySelector('img')!);
  expect(screen.getByRole('button', { name: 'Replace photo' })).toBeTruthy();
  expect(screen.queryByRole('radio')).toBeNull();
  unmount();
  expect(revokeObjectURL).toHaveBeenCalledWith('blob:portrait');
});

test('clicking initials previews the crop, then retries the same reservation before publishing', async () => {
  vi.stubGlobal('URL', { createObjectURL: () => 'blob:preview', revokeObjectURL: vi.fn() });
  const { request, onPhotoChanged } = fixture();
  toggle();
  fireEvent.click(screen.getByText('AL'));
  const input = screen.getByLabelText('Choose lead photo');
  const file = new File(['original'], 'private-name.png', { type: 'image/png' });
  fireEvent.change(input, { target: { files: [file] } });
  const save = await screen.findByRole('button', { name: 'Save photo' });
  expect(request).not.toHaveBeenCalled();
  expect(screen.queryByRole('radio')).toBeNull();
  vi.mocked(uploadFileBytes).mockRejectedValueOnce(Error('Interrupted')).mockResolvedValueOnce({
    id: 'new',
    state: 'Ready',
    category: 'photo',
  });
  fireEvent.click(save);
  const retry = await screen.findByRole('button', { name: 'Retry upload' });
  expect(request).toHaveBeenCalledWith(
    '/leads/fixture/attachments',
    'POST',
    {
      name: 'lead-photo.jpg',
      contentType: 'image/jpeg',
      size: 3,
      category: 'photo',
    },
    expect.any(String),
  );
  expect(onPhotoChanged).not.toHaveBeenCalled();
  fireEvent.click(retry);
  await waitFor(() => expect(onPhotoChanged).toHaveBeenCalledTimes(1));
  expect(request).toHaveBeenCalledTimes(1);
  expect(uploadFileBytes).toHaveBeenCalledTimes(2);
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('Files accepts images as attachments without replacing the saved portrait', async () => {
  const request = vi.fn()
    .mockResolvedValueOnce({ items: [{
      id: 'portrait', category: 'photo', name: 'lead-photo.jpg', size: 3,
      createdAt: '2026-01-01T00:00:00Z', version: 2, state: 'Ready',
    }] })
    .mockResolvedValueOnce({ id: 'receipt', state: 'Pending' });
  const onPhotoChanged = vi.fn();
  render(
    <LeadFiles leadId="fixture" photoId="portrait" request={request} canEdit demo={false}
      onPhotoChanged={onPhotoChanged} />,
  );
  expect(await screen.findByText(/Active lead photo/)).toBeTruthy();
  const types = screen.getByRole('combobox', { name: 'File type' }) as HTMLSelectElement;
  expect(Array.from(types.options, option => option.value)).toEqual(['document', 'billing', 'kyc']);
  fireEvent.change(types, { target: { value: 'billing' } });
  const file = new File(['png'], 'receipt.png', { type: 'image/png' });
  vi.mocked(uploadFileBytes).mockResolvedValueOnce({
    id: 'receipt', category: 'billing', state: 'Ready', name: file.name,
    size: file.size, createdAt: '2026-01-02T00:00:00Z',
  });
  fireEvent.change(screen.getByLabelText('Upload lead attachment'), { target: { files: [file] } });
  expect(await screen.findByText('receipt.png')).toBeTruthy();
  expect(request).toHaveBeenLastCalledWith(
    '/leads/fixture/attachments', 'POST',
    { name: file.name, size: file.size, contentType: 'image/png', category: 'billing' },
    expect.any(String),
  );
  expect(screen.getByText(/Active lead photo/)).toBeTruthy();
  expect(onPhotoChanged).not.toHaveBeenCalled();
});
