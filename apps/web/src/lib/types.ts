import type { AccentPalette } from './accent';
import type { FontStyle } from './fonts';
export type Entity = { id: string; [key: string]: any };
export type Lead = Entity & {
  avatarId?: string | null;
  photoId?: string | null;
  name: string;
  company: string;
  phone: string;
  email: string;
  stage: string;
  version: number;
  source: string;
  enquiryDate: string;
  location: string;
  zone: string;
  comments: string;
  assignedToUid: string | null;
  createdAt: string;
  doNotContact: boolean;
  needsReview: boolean;
};
export type Task = Entity & {
  changeHistory?: { action: string; comment: string; createdAt: string }[];
  lead?: {id: string; name: string; company: string; photoId?:string|null; avatarId?: string | null} | null;
  title: string;
  dueAt: string;
  timezone: string;
  state: string;
  version: number;
  leadId: string | null;
};
export type Session = {
  emailBeta?: boolean;
  workspaceRevision?: string;
  identity: { uid: string; email: string; name: string; photoURL?: string };
  mode: 'live' | 'demo';
  workspaceSettings?: {
    version: number;
    exportsEnabled: boolean;
    assignedOnly: boolean;
    memberExportsEnabled?: boolean;
    memberIntelligenceEnabled?: boolean;
  };
  member: (Entity & { leadFeatureAccess?: { export: boolean; intelligence: boolean } }) | null;
  preferences: {
    timezone: string;
    appearance: 'light' | 'dark' | 'system';
    bookMode?: boolean;
    fontStyle?: FontStyle;
    accentPalette?: AccentPalette;
    dashboardField?: string;
    displayScale?: 85 | 90 | 100 | 110 | 125;
    automaticReminders?: boolean;
    reminderTime?: string;
    nextWeekRule?: 'seven_days' | 'next_monday';
    moveWeekends?: boolean;
  };
  invitation?: { id: string; role: string; scope: string } | null;
};
export const stages = [
  'New',
  'Working',
  'Qualified',
  'Meeting booked',
  'Nurture',
  'Disqualified',
  'Won',
];
export const outcomes = [
  'Connected',
  'No answer',
  'Busy',
  'Voicemail',
  'Wrong number',
  'Failed',
];
export const dateOnly = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
export const displayDate = (v: string, tz?: string) =>
  !v
    ? 'Not recorded'
    : new Intl.DateTimeFormat('en-IN', {
        day: 'numeric',
        month: 'short',
        ...(v.includes('T')
          ? { hour: 'numeric', minute: '2-digit', timeZone: tz }
          : {}),
      }).format(new Date(v.includes('T') ? v : v + 'T12:00:00'));
export const initials = (s: string) => {
  const words = s.trim().split(/\s+/).filter(Boolean);
  const chosen = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  const segmenter =
    typeof Intl.Segmenter === 'function'
      ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
      : null;
  return (
    chosen
      .map((word) =>
        segmenter
          ? segmenter.segment(word)[Symbol.iterator]().next().value?.segment ||
            ''
          : Array.from(word)[0] || '',
      )
      .join('')
      .toLocaleUpperCase() || '?'
  );
};

export type Assignee = { id: string; name: string; active: boolean; leadAssignable?: boolean };
