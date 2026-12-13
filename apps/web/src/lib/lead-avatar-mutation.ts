import type { ApiClient } from './api';
import type { Lead } from './types';

export type AvatarChange = {
  key: string;
  avatarId: string | null;
  expectedVersion: number;
  reconcileFirst?: boolean;
};

type AvatarResult = { status: 'confirmed' | 'conflict'; lead: Lead };

const uncertain = (error: unknown) =>
  !(error instanceof Error) || !('status' in error) ||
  (typeof error.status === 'number' && (error.status >= 500 || error.status === 0)) ||
  ('code' in error && error.code === 'API_UNAVAILABLE');

export async function commitLeadAvatar(
  request: ApiClient<Lead>, id: string, change: AvatarChange,
): Promise<AvatarResult> {
  const url = '/leads/' + encodeURIComponent(id);
  const { avatarId, expectedVersion, key, reconcileFirst } = change;
  async function reconcile(): Promise<AvatarResult | null> {
    const lead = await request(url);
    if (lead?.id !== id) throw Error('The current lead could not be confirmed.');
    if (lead.avatarId === avatarId) return { status: 'confirmed', lead };
    if (!Object.hasOwn(lead, 'avatarId') || lead.archived || lead.version !== expectedVersion)
      return { status: 'conflict', lead };
    return null;
  }
  if (reconcileFirst) {
    const known = await reconcile();
    if (known) return known;
  }
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const lead = await request(url, 'PATCH', { avatarId, expectedVersion }, key);
      if (lead?.id === id && lead.avatarId === avatarId)
        return { status: 'confirmed', lead };
      throw Error('The avatar save could not be confirmed.');
    } catch (error) {
      if (error instanceof Error && 'code' in error &&
          ['STALE_VERSION', 'ARCHIVED'].includes(String(error.code)))
        return { status: 'conflict', lead: await request(url) };
      if (!uncertain(error)) throw error;
      const known = await reconcile();
      if (known) return known;
      if (attempt === 1) throw Error('Could not confirm the avatar save. Try again to check its status.');
    }
  }
  throw Error('Could not confirm the avatar save.');
}
