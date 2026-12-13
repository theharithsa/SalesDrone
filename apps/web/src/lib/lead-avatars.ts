import catalog from '../assets/lead-avatars/catalog.json';

export const avatarCatalog = catalog.avatars;
export const avatarCatalogVersion = catalog.catalogVersion;
const byId = new Map(avatarCatalog.map(entry => [entry.id, entry]));

export function defaultAvatarIndex(leadId: string) {
  let hash = 0;
  for (let index = 0; index < leadId.length; index++)
    hash = (Math.imul(hash, 31) + leadId.charCodeAt(index)) | 0;
  return ((hash % 25) + 25) % 25;
}

export function avatarForLead(leadId?: string | null, avatarId?: string | null) {
  if (!leadId?.trim()) return null;
  return (avatarId && byId.get(avatarId)) || avatarCatalog[defaultAvatarIndex(leadId)];
}
