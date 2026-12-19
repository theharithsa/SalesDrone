import { createContext, useContext, useState, type ReactNode } from 'react';
import { readStored, writeStored } from '../lib/browser-storage';

// Demo photos never touch the CRM or browser storage. The provider is keyed by account.
type DemoPhoto = { id: string; file: File; createdAt: string };
export const DemoPhotos = createContext({
  photos: new Map<string, DemoPhoto>(),
  setPhoto: (_id: string, _photo?: DemoPhoto) => {},
});
export const LeadAppearance = createContext({
  visible: true,
  toggle: (_next: boolean) => {},
  temporary: false,
});
export function LeadAppearanceProvider({ owner, children }: { owner: string; children: ReactNode }) {
  const [photos, setPhotos] = useState(() => new Map<string, DemoPhoto>());
  function setPhoto(id: string, photo?: DemoPhoto) {
    setPhotos((previous) => {
      const next = new Map(previous);
      if (photo) next.set(id, photo);
      else next.delete(id);
      return next;
    });
  }
  const key = 'salesdrone.leadAvatars.' + owner;
  const [visible, setVisible] = useState(() => readStored('localStorage', key) !== 'false');
  const [temporary, setTemporary] = useState(false);
  function toggle(next: boolean) {
    setVisible(next);
    setTemporary(!writeStored('localStorage', key, String(next)));
  }
  return (
    <LeadAppearance.Provider value={{ visible, toggle, temporary }}>
      <DemoPhotos.Provider value={{ photos, setPhoto }}>{children}</DemoPhotos.Provider>
    </LeadAppearance.Provider>
  );
}
export function LeadAppearanceSwitch() {
  const { visible, toggle, temporary } = useContext(LeadAppearance);
  return (
    <label className="lead-picture-switch">
      <span>
        <strong>Illustrated lead avatars</strong>
        <small>When off, leads without photos show their initials. Uploaded photos always appear.</small>
        <small>
          {temporary ? 'Applies to this session only.' : 'Saved automatically in this browser.'}
        </small>
      </span>
      <input
        type="checkbox"
        role="switch"
        aria-label="Illustrated lead avatars"
        checked={visible}
        onChange={(e) => toggle(e.target.checked)}
      />
    </label>
  );
}
