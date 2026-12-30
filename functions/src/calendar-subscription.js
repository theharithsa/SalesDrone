import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import { AppError, parse } from './contracts.js';
import { hash, path } from './policy.js';
import { calendarEntriesInTransaction, serializeCalendar } from './calendar.js';

const gate = path('operational', 'calendarFeed');
const ownerPath = uid => path('calendarSubscriptions', uid);
const lookupPath = digest => path('calendarTokens', digest);
const lookup = proof => hash('calendar:v1:' + proof);
// Never derive the credential destination from Host, Origin or forwarded headers.
export const calendarOrigins = Object.freeze({
  'pre-production': 'https://salesdrone-preprod-ingress-qoyfkgcrbq-el.a.run.app',
  production: 'https://salesdrone-ingress-qoyfkgcrbq-el.a.run.app',
});

const unavailable = () => new AppError(404, 'NOT_FOUND', 'Calendar unavailable');
export const subscriptionChange = z.object({
  action: z.enum(['create', 'rotate', 'revoke']),
  expectedVersion: z.number().int().nonnegative(),
}).strict();

async function statusFor(store, record) {
  return { enabled: (await store.get(gate))?.privacyVerified === true,
    active: Boolean(record?.digest), version: record?.version ?? 0 };
}

export async function subscriptionStatus(store, uid) {
  return statusFor(store, await store.get(ownerPath(uid)));
}

// Only the initiating request receives the new secret. mutate() persists
// the status alone, so a lost response requires a status read and rotation.
export async function changeSubscription(req, mutate, environment) {
  if (!Object.hasOwn(calendarOrigins, environment)) throw unavailable();
  const origin = calendarOrigins[environment];
  const { action, expectedVersion } = parse(subscriptionChange, req.body);
  const secret = action === 'revoke' ? null : randomBytes(32).toString('base64url');
  let issued = false;
  const status = await mutate(req, 'leads:read', async (tx, member) => {
    const key = ownerPath(member.uid);
    const old = await tx.get(key);
    const current = await statusFor(tx, old);
    if (!current.enabled && action !== 'revoke') throw unavailable();
    if (expectedVersion !== current.version || current.active === (action === 'create'))
      throw new AppError(409, 'CALENDAR_STALE', 'Calendar link changed. Refresh and try again.');
    const version = current.version + 1;
    const digest = secret && lookup(hash(secret));
    if (old?.digest) tx.delete(lookupPath(old.digest));
    if (digest) tx.set(lookupPath(digest), { uid: member.uid, version });
    tx.set(key, { digest, version });
    issued = Boolean(secret);
    return { enabled: current.enabled, active: Boolean(digest), version };
  }, { idempotent: true, onReplay: () => { issued = false; } });
  if (issued && status.active && status.version === expectedVersion + 1)
    return { ...status, url: origin + '/api/v1/calendar/feed/' + secret + '.ics' };
  return status;
}

export async function serveCalendar(store, req, res, at, telemetry) {
  res.set({ 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer',
    'X-Robots-Tag': 'noindex, nofollow' });
  // A public synthetic probe verifies URL handling through both hops before
  // enabling token issuance. It can never access Firestore or real events.
  if (req.get('x-sdr-calendar-probe') === 'empty')
    return res.type('text/calendar; charset=utf-8').end(serializeCalendar([]));
  const proof = req.get('x-sdr-calendar-proof');
  if (!/^[a-f0-9]{64}$/.test(proof || '') || req.originalUrl !== '/api/v1/calendar/feed' ||
      req.headers['transfer-encoding'] || Number(req.headers['content-length'] || 0)) throw unavailable();
  const digest = lookup(proof);
  const entries = await store.run(async tx => {
    const link = await tx.get(lookupPath(digest));
    if (!link || (await tx.get(gate))?.privacyVerified !== true) throw unavailable();
    const owner = await tx.get(ownerPath(link.uid));
    if (owner?.digest !== digest || owner.version !== link.version) throw unavailable();
    try {
      return await calendarEntriesInTransaction(tx, { uid: link.uid }, at);
    } catch (error) {
      if (error.status === 403) throw unavailable();
      throw error;
    }
  });
  telemetry?.stage?.('calendar_snapshot', { 'calendar.event_count': entries.length });
  const body = serializeCalendar(entries);
  const tag = '"' + hash(digest + body) + '"';
  res.set('ETag', tag).type('text/calendar; charset=utf-8');
  if (req.get('if-none-match') === tag) return res.status(304).end();
  res.set('Content-Length', String(Buffer.byteLength(body))).end(req.method === 'HEAD' ? undefined : body);
}
