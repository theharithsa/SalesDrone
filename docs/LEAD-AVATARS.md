# Shared lead avatars

Select the portrait on an editable, active lead to preview a square crop and save
a [private shared photo](ATTACHMENTS.md). A confirmed photo takes precedence.
Removing the active file restores one of 25 shared icons or the automatic icon.
Turning off **Illustrated lead avatars** under **Appearance & time** instead shows
initials for leads without photos. Missing names use a neutral silhouette.
This browser preference never changes the shared icon, photo or staff profile.

## Contract and compatibility

- The shared v1 catalog is pinned to SHA-256
  `65e4ac886c0eb960c3e00bd7c73240a55a5585d3c4a24872ac0ac76e3b21c4b3`.
  The checked-in file is byte-identical to the public Storage object. All 25 remote
  PNGs were checked against their catalog SHA-256 values, dimensions and alpha
  channels. The web build also includes 48 px transparent previews.
- `PATCH /api/v1/leads/{id}` accepts `{"avatarId":"sd-04","expectedVersion":7}`.
  Send JSON null to reset or omit the field to keep the existing selection. Only
  the 25 exact IDs are writable. Detail includes `avatarId: null` for older records.
  A detail response with the property absent means editing is unavailable.
- The default folds the exact nonblank lead ID's UTF-16 units using Java's signed
  32-bit string hash and applies floor modulo 25. Unknown avatar IDs take the same
  default. A blank lead ID has no image.
- Writes recheck active membership, lead edit permission, assignment, archive
  status and the current record version. Browser access uses App Check. Existing
  scoped API clients can omit the idempotency header. New clients use one UUID per
  change. After a lost reply, read current detail before repeating the same body
  and key. A stale version requires a fresh choice.
- Authorized list, company, search, archive, dashboard, task, activity, report and
  correspondence projections reuse records already read for access checks. Excel
  column order and workbook mappings have the same format.
- The lead revision advances once on an actual avatar change. An avatar-only
  update preserves scoring evidence, contact fields, timestamps and existing
  outreach. A no-op leaves the lead revision unchanged.

## Production rollout order

1. Verify the catalog and previews, then deploy Functions to pre-prod alongside
   the existing authorization and review checks. Confirm null on an old record,
   set and reset with the current version, and verify the shared revision.
2. Verify browser-side URL masking before production. The Dynatrace event modifier
   normalizes lead URLs to a route template and strips avatar URL query strings and
   fragments before sending. The SalesDrone user-event pipeline drops matching
   records with raw URLs as a fallback for older browsers or early SDK events.
   Backend telemetry uses route templates and an aggregate avatar event.
3. Publish Web Hosting with the narrow Storage host addition to `img-src`.
   Deploy Functions before Hosting in each environment so old clients continue
   working and new clients can detect capability from detail. Bucket rules and
   direct Firestore access policies need no changes or backfill.
4. Use one synthetic lead across the approved native and browser clients. Set an
   icon in the browser, compare both native clients after revision refresh, reset
   from another client, and compare the computed default. Record native-client
   blockers before production promotion.

The Android 1.6.0 review workspace packages the same lead service from ed9ba0a.
The live workspace always uses the authenticated service.

## Candidate evidence

- The 20 Auth and Firestore emulator cases passed. The avatar case covers old
  records, strict input, current permissions, stable scores, no-op, lost-response
  replay, ordinary and bulk edits, archive denial, changed workspace revisions,
  and a second authorized client resetting the same fictional lead.
- Local Chromium loaded the production build with the app's Hosting CSP. It
  requested 25 distinct original images with no CRM headers or referrer. All 25
  embedded previews rendered with Storage blocked and the browser offline.
- Tested the picker at 390, 400, 599, 600, 768, 1024, 1280, 1440, and 1920 CSS
  pixels, including a 560 px short window. Verified save, reset, keyboard
  selection, Escape, and returned focus in the signed-out synthetic demo.
- The Android emulator exercised the bundled service with synthetic data. It confirmed
  version checks, a duplicate request, persistence through reopening and a reset.
  Its catalog matches the web catalog byte for byte. The isolated reviewer stores its
  own records. A shared signed-in Android and iOS device test against the same
  synthetic service is still outstanding.

[Desktop capture](../site/assets/screenshots/lead-avatar-picker-desktop.jpg) ·
[Mobile capture](../site/assets/screenshots/lead-avatar-picker-mobile.jpg)
