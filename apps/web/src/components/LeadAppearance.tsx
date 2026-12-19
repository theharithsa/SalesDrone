import { createContext, useContext, useState, type ReactNode } from 'react';
import { readStored, writeStored } from '../lib/browser-storage';

export const LeadAppearance = createContext({
  visible: true,
  toggle: (_next: boolean) => {},
  temporary: false,
});
export function LeadAppearanceProvider({
  owner,
  children,
}: {
  owner: string;
  children: ReactNode;
}) {
  const key = 'salesdrone.leadAvatars.' + owner;
  const [visible, setVisible] = useState(() => readStored('localStorage', key) !== 'false');
  const [temporary, setTemporary] = useState(false);
  function toggle(next: boolean) {
    setVisible(next);
    setTemporary(!writeStored('localStorage', key, String(next)));
  }
  return (
    <LeadAppearance.Provider value={{ visible, toggle, temporary }}>
      {children}
    </LeadAppearance.Provider>
  );
}
export function LeadAppearanceSwitch() {
  const { visible, toggle, temporary } = useContext(LeadAppearance);
  return (
    <label className="lead-picture-switch">
      <input type="checkbox" checked={visible} onChange={(e) => toggle(e.target.checked)} />
      Show lead photos and avatars {temporary ? 'for this session' : 'in this browser'}
    </label>
  );
}
