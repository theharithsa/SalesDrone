import { readWorkspaceSettings } from './workspace-settings.js';
import { TOKEN_SCOPES } from './api-scopes.js';
import { createHash } from 'node:crypto';
import { AppError, PRESETS } from './contracts.js';
export const ROOT = 'workspaces/avinyatech';
export const ADMIN_EMAILS = ['spraghav@gmail.com', 'theharithsa@gmail.com'];
export const hash = (value) => createHash('sha256').update(value).digest('hex');
export const path = (collection, id) =>
  `${ROOT}/${collection}${id ? '/' + id : ''}`;
export function googleIdentity(token) {
  if (
    !token?.uid ||
    typeof token.email !== 'string' ||
    !token.email_verified ||
    token.firebase?.sign_in_provider !== 'google.com'
  )
    throw new AppError(
      403,
      'GOOGLE_REQUIRED',
      'Sign in with a verified Google account',
    );
  return {
    uid: token.uid,
    email: token.email.toLowerCase(),
    name: token.name || token.email,
    ...(typeof token.picture === 'string' &&
    /^https:\/\/[^/]+\.googleusercontent\.com\//.test(token.picture)
      ? { photoURL: token.picture }
      : {}),
  };
}
export async function resolveIdentity(store, identity, bootstrapAdminEmails = ADMIN_EMAILS, onCreated,
  select = (member) => member) {
  return store.run(async (tx) => {
    const member = await tx.get(path('members', identity.uid));
    if (bootstrapAdminEmails.includes(identity.email)) {
      const key = path('adminBindings', hash(identity.email));
      const binding = await tx.get(key);
      if (binding && binding.uid !== identity.uid)
        throw new AppError(
          403,
          'ADMIN_BOUND',
          'This administrator identity is already bound',
        );
      if (!member) {
        const m = {
          ...identity,
          id: identity.uid,
          role: 'Admin',
          scope: 'all',
          capabilities: PRESETS.Admin,
          active: true,
          version: 1,
        };
        tx.set(key, { uid: identity.uid });
        tx.set(path('members', identity.uid), m);
        await onCreated?.(tx, m);
        return select(m, tx);
      }
    }
    return select(member?.active ? member : null, tx);
  });
}
export async function effectiveMember(store, member) {
  if (!member) return null;
  const config = await readWorkspaceSettings(store, { includeResearchVersion: true });
  const isAdmin = member.role === 'Admin';
  const memberExport = member.leadExportAccess === 'allow' ||
    (member.leadExportAccess !== 'deny' && config.memberExportsEnabled);
  const intelligence = isAdmin || config.memberIntelligenceEnabled;
  const capabilities = isAdmin
    ? [...new Set([
        ...member.capabilities,
        ...(member.capabilities.includes('imports:write') ? ['imports:read', 'imports:share'] : []),
        'hygiene:read', 'hygiene:run', 'hygiene:ai', 'assistant:query',
      ])]
    : member.capabilities;
  const effective = {
    ...member,
    capabilities: intelligence ? capabilities : capabilities.filter(
      (capability) => capability !== 'assistant:query' && capability !== 'hygiene:ai',
    ),
    leadFeatureAccess: {
      export: config.exportsEnabled && (isAdmin || memberExport),
      intelligence,
    },
    scope: !isAdmin && config.assignedOnly ? 'assigned' : member.scope,
    accessPolicyVersion: config.version,
  };
  // Preserve the access key of saved research when member-only feature switches change.
  Object.defineProperty(effective, 'researchAccess', {
    value: { version: config.researchPolicyVersion, capabilities },
  });
  return effective;
}
export function assertLeadFeature(member, feature) {
  if (member.leadFeatureAccess[feature]) return;
  if (feature === 'export')
    throw new AppError(403, 'EXPORT_DISABLED', 'Lead exports are disabled by your administrator');
  throw new AppError(403, 'INTELLIGENCE_DISABLED', 'AvinyaIntelligence is disabled by your administrator');
}
export const sameAccess = (a, b) =>
  a.version === b.version &&
  a.scope === b.scope &&
  (a.accessPolicyVersion || 1) === (b.accessPolicyVersion || 1);
export async function requireMember(store, identity, capability) {
  const m = await effectiveMember(
    store,
    await store.get(path('members', identity.uid)),
  );
  if (!m?.active)
    throw new AppError(
      403,
      'DEMO_ONLY',
      'Live workspace access has not been granted',
    );
  const access = identity.personalAccess;
  if (access) {
    const token = await store.get(path('personalAccessTokens', access.id));
    if (
      !token?.active ||
      token.ownerUid !== m.uid ||
      token.tokenHash !== access.digest ||
      token.expiresAt <= access.now() ||
      m.role !== 'Admin'
    )
      throw new AppError(
        401,
        'INVALID_TOKEN',
        'Personal access token is invalid, expired or revoked',
      );
    if (
      !access.requiredScopes?.length ||
      access.requiredScopes.some((scope) => !token.scopes.includes(scope))
    )
      throw new AppError(
        403,
        'TOKEN_SCOPE',
        'This token does not have the required API scope',
      );
    const granted = new Set(
      TOKEN_SCOPES.filter((s) => token.scopes.includes(s.id)).map(
        (s) => s.capability,
      ),
    );
    // Existing membership policy needs this baseline internally. The route-level
    // PAT scope still gates every data read, so a tasks-only key cannot read leads.
    granted.add('leads:read');
    m.capabilities = m.capabilities.filter((c) => granted.has(c));
    // Preserve request policy through nested domain transactions without serializing it.
    Object.defineProperty(m, 'personalAccess', {
      value: access,
      enumerable: false,
    });
  }
  if (
    capability &&
    (!m.capabilities.includes(capability) ||
      !m.capabilities.includes('leads:read'))
  )
    throw new AppError(
      403,
      'FORBIDDEN',
      'You do not have permission for this action',
    );
  return m;
}
export const scopeFilters = (m) =>
  m.scope === 'all' ? [] : [['assignedToUid', '==', m.uid]];
export function canReadLead(m, lead) {
  return !!lead && (m.scope === 'all' || lead.assignedToUid === m.uid);
}
export async function leadAccess(store, m, id) {
  const l = await store.get(path('leads', id));
  if (!canReadLead(m, l))
    throw new AppError(404, 'NOT_FOUND', 'Lead not found');
  return l;
}
export function assertVersion(entity, expected) {
  if (entity.version !== expected)
    throw new AppError(
      409,
      'STALE_VERSION',
      'This record changed. Refresh before saving.',
    );
}
export function validateTimezone(tz) {
  try {
    new Intl.DateTimeFormat('en', { timeZone: tz });
  } catch {
    throw new AppError(400, 'TIMEZONE', 'Choose a valid IANA timezone');
  }
}
