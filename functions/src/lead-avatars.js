export const leadAvatarIds = Array.from({ length: 25 }, (_, index) =>
  'sd-' + String(index + 1).padStart(2, '0'),
);

export const leadAvatarId = lead => leadAvatarIds.includes(lead?.avatarId) ? lead.avatarId : null;

export function publicLead(lead) {
  const { avatarEdit, ...record } = lead;
  return { ...record, avatarId: leadAvatarId(lead) };
}

// Old leads and ordinary mutations use the record revision. Avatar-only edits
// retain the score evidence revision, including across consecutive icon changes.
export function leadEvidenceVersion(lead) {
  return lead.avatarEdit && lead.avatarEdit.version === lead.version ? lead.avatarEdit.evidenceVersion : lead.version;
}
