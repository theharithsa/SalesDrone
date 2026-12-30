# SalesDrone API integration guide

Application release **v2.17.0**, OpenAPI contract **1.42.0**. All application operations
use `/api/v1`; version numbers for the app and contract are independent.

- [Interactive Swagger portal](https://sales-drone-avinya.firebaseapp.com/api/docs)
- [Download OpenAPI 3.1 JSON](https://sales-drone-avinya.firebaseapp.com/openapi.json)
- [Public source contract](openapi.json)

The portal documents all **119 supported operations**, including GET (read), POST
(create or an explicit action), PATCH (update), PUT (attachment bytes) and DELETE (removal/revocation).
Workspace lead-data reset is a separate Admin-only, previewed operation. Try it out performs
real operations against the signed-in credential's workspace. Use synthetic test
records for write experiments, and archive them afterward.

## Checking for workspace changes

Google clients can opt in with `GET /api/v1/me?includeCacheRevision=1`. Omit the parameter for the original response. Other values return HTTP 400. An active member with `leads:read` receives an opaque `workspaceRevision` string. The Google and App Check requirements for this endpoint are unchanged. Demo and non-reader profiles omit the field.

Compare revisions only for the same verified session. A difference invalidates cached CRM reads. Fetch the affected screens with normal authorization. Never use this value as an access grant, concurrency version, cursor, or count. Keep a bounded refresh interval for time-based results, older deployments and changes outside the application transaction layer.

## Company directory and workbook updates

GET /api/v1/companies requires leads:read and applies current lead scope. It returns distinct company keys and display names from active leads. Use the optional case-insensitive name prefix and opaque cursor to page. To list the leads for a company, pass a company exact filter to GET /api/v1/leads.

POST /api/v1/leads/export includes each row’s id and version. In reviewed import update mode, send these as leadId and leadVersion on the corresponding row. A supplied ID must resolve within current access. Preview compares editable nonblank columns, canonicalizes sales stage names and requires explicit review for differing values on a stale version. Changes after review require a refreshed comparison before commit.

## Edit lead details and assignment together

Contract 1.50.0 adds optional `assignedToUid` to `PATCH /api/v1/leads/{id}`. Include the current `expectedVersion`. Omit the owner to leave it unchanged, pass an active member ID with lead access to reassign, or pass JSON null to unassign. Only Admins with both `leads:edit` and `assignments:write` can supply this field. Personal access tokens require both scopes. A UUID `Idempotency-Key` supports replay of the same assignment edit. The separate assignment route remains available.

The response includes the updated lead. Reassignment cancels pending outreach and notifies the new owner. A missing permission (403), invalid assignee or missing contact restriction reason (400), or stale version or archived assignment (409) rejects the entire edit. Refresh before retrying a version conflict. Archiving remains a separate confirmed POST.

## Assign a new lead

Send an optional `assignedToUid` in `POST /api/v1/leads`. Omitting it assigns
the lead to the creator. Supplying it requires an Admin with `leads:create`
and `assignments:write`. A personal access token needs both scopes. The
recipient must be active and have lead read access. Ineligible recipients
return `400 ASSIGNEE`. The lead, creator attribution, initial assignment and
notification commit together. The same idempotency key and body never create a
second lead or notification. The API rechecks the caller's permissions on replay.
The Admin directory includes a `leadAssignable` indicator.

## Email preferences

Active members can read and update their own preferences with
`GET/PATCH /api/v1/email/preferences`. Lead updates, shared-task updates,
digests and release announcements default to on. Saved false values retain
the opt-out. A PATCH requires `expectedVersion`. Older clients can omit
`releaseUpdates` to keep the current choice. Only Admins manage workspace
delivery and event policy.

## Product choices

`GET /api/v1/field-options` reports an active Product or Products dropdown as
`multiSelect`. Lead records can still contain a previously saved string. Read
either a string or an array and submit an array for multiple selections. Related
native client releases are managed independently.

Admins can send `renameChoice: { fieldId, from, to }` on the existing
`PATCH /api/v1/field-options` with the current `expectedVersion` and `values`.
A successful rename updates matching saved selections, including archived leads.
Contract 1.49.0 adds optional `GET /api/v1/companies?view=summary` for signed-in Google members with App Check and `leads:read`. Omit the view for the existing names-only response, including scoped tokens. An invalid view or cursor returns 400. Personal tokens cannot request summaries (403). A hidden company field returns no rows. Search by case-insensitive prefix with `search`.

The limit applies to active leads in scope (default 30, maximum 100). Each row counts leads and pending shared tasks on that page. When `hasMoreLeads` is true, show a lower bound. Follow `nextCursor` with the same view and search. Merge the repeated key once, sum both counts and retain the newest call and associated name. Without calls, keep the first available name. Distinct assignments, including a mix with unassigned leads, set `multipleOwners` and clear the common UID. Restart on access or filter changes. The directory is a live read and pages can change between requests.

Contract 1.48.0 resolves indexed choice keys to current labels on read, including custom multi-selects. Replacing one value in a list also renames that choice. Save removals separately. A completed rename can report zero physical lead rewrites. Earlier pending jobs must drain before editing. Duplicate or invalid values return 400 and stale settings return 409.

File reservations optionally accept `category` (document, billing, kyc or photo). An active photo is referenced by `photoId`. Fetch content through the authenticated lead attachment endpoint. Existing file access and version checks apply.

## Choose authentication

### Personal Access Tokens for integrations

An active administrator opens **Settings → Developer settings → Personal Access
Tokens**, chooses Generate token, supplies a name, selects explicit scopes and a
7-, 30- or 90-day lifetime, then copies the one-time result into a trusted secret
manager. Choose at least one scope. The form initially selects `leads:read`, but you can replace it with a tasks-only or other specific scope. Up to 20 unexpired
active tokens are allowed per admin. Expired entries are retired when issuing a new
token. The list is paginated and shows only metadata and a safe prefix.

```sh
# SALESDRONE_TOKEN is supplied by your secret manager, not committed source.
curl 'https://sales-drone-avinya.firebaseapp.com/api/v1/leads?limit=10' \
  -H "Authorization: Bearer $SALESDRONE_TOKEN"
```

Send the raw token only in `Authorization: Bearer …`, over HTTPS. Never put it in a
URL, spreadsheet, browser bundle, screenshot, log or Git repository. A valid PAT
does not need App Check: its independent credential verification replaces the
browser attestation requirement for the explicitly supported data operations.
Google browser authentication still requires App Check in production.

In Swagger, open **Authorize**, enter the raw value under `personalAccessToken`
without the `Bearer` prefix, and authorize only one identity method at a time.
The portal keeps authorization in tab memory, clears it on page exit, disables the
remote schema validator, loads its pinned Swagger assets locally and permits API
requests only to its own origin. It has no RUM or session replay script. Clear
Authorize when finished and close the tab on shared devices.

Only a SHA-256 hash of the high-entropy credential is stored. The full token is
returned once by POST and cannot be recovered from the list. Token creation is
intentionally **not idempotent**, rejects Idempotency-Key and never puts the raw
credential into the replay store. If the creation response is lost, refresh the
list, revoke the unknown token and create a replacement. Names are not unique IDs.

Each request verifies the token, expiry, enabled Firebase Auth account with a Google provider and active Admin membership, then checks the
operation scope and the owner's current capabilities and assigned/all-lead scope.
A token never broadens its owner's access. Business transactions recheck current
membership and token policy. Demotion, suspension, revocation and expiry stop later
authorization checks; already completed operations are not rolled back. A request
already doing external work cannot be retroactively unsent.

### Google browser sessions

Google-only operations require **both** `Authorization: Bearer <Firebase ID token>`
and `X-Firebase-AppCheck: <attestation>`. The web app supplies these automatically.
Swagger documents the two schemes for advanced authenticated use; Settings is the
normal interface for administration. Unapproved Google accounts cannot read live
records. Token issuance/list/revocation requires Google sign-in, App Check, an active
Admin role and members:write; credentials can manage only their owner's tokens.

PATs cannot bootstrap identity, accept invitations, manage people, edit workspace
settings, register/test devices, issue/revoke tokens, or invoke AI brief/score
refresh endpoints. These operations remain in the portal with their Google-only
security requirements. Existing automatic reminder behavior still applies to new
notes, including notes created through an integration.

## Token scopes

| Scope | Allowed operations |
|---|---|
| `leads:read` | List/get permitted leads; read stage journey |
| `leads:create` | Create enquiries, including their initial discussion fields |
| `leads:edit` | Update enquiry details and sales stage |
| `leads:archive` | Archive a lead; does not permanently delete history |
| `assignments:write` | Change lead assignment, subject to existing member policy |
| `activities:read` | Read a lead's comments/call timeline |
| `activities:write` | Append calls/notes and correct entries; notes may enqueue automatic reminder analysis |
| `tasks:read` | Read the owner's permitted reminders |
| `tasks:write` | Create/edit/delete personal reminders and edit automatic reminders |
| `imports:read` | Read owned import jobs and validation errors |
| `imports:write` | Preview and commit imports, including their new leads/comments |
| `scores:read` | Read reported lead scores |
| `dashboard:read` | Read the permitted dashboard and summary |
| `configuration:read` | Read lead fields/dropdowns and scoring configuration |
| `notifications:read` | Read the owner's notification inbox |
| `notifications:write` | Mark the owner's notifications read/unread |

A call that includes `stage` also requires `leads:edit`. A call with a manual
`followUp` also requires `tasks:write`. These compound scopes are enforced again
inside the write transaction. Lead edits, lead creation and imports can append
source discussion comments as part of their documented operation. Suppression or
archiving may cancel pending outreach for safety without a separate task grant.

## Create, read, update and remove

The full request/response schemas are in Swagger; these are minimal examples.
Replace example IDs, dates and versions with the values returned by your API.
Only send write requests with scopes you intended to grant.

```sh
# CREATE: enquiryDate is required for an ordinary new enquiry. Customer name is optional. Manual browser entry requires a phone number.
curl -X POST 'https://sales-drone-avinya.firebaseapp.com/api/v1/leads' \
  -H "Authorization: Bearer $SALESDRONE_TOKEN" \
  -H 'Content-Type: application/json' \
  -H "Idempotency-Key: $REQUEST_UUID" \
  --data '{"name":"Synthetic API enquiry","enquiryDate":"2026-10-25"}'

# READ: use the returned id; list responses have items and nextCursor.
curl "https://sales-drone-avinya.firebaseapp.com/api/v1/leads/$LEAD_ID" \
  -H "Authorization: Bearer $SALESDRONE_TOKEN"

# UPDATE: read the latest record first; expectedVersion prevents lost updates.
curl -X PATCH "https://sales-drone-avinya.firebaseapp.com/api/v1/leads/$LEAD_ID" \
  -H "Authorization: Bearer $SALESDRONE_TOKEN" \
  -H 'Content-Type: application/json' \
  --data '{"expectedVersion":1,"stage":"Working"}'

# REMOVE A LEAD FROM ACTIVE WORK: archive, preserving its history.
curl -X POST "https://sales-drone-avinya.firebaseapp.com/api/v1/leads/$LEAD_ID/archive" \
  -H "Authorization: Bearer $SALESDRONE_TOKEN" \
  -H 'Content-Type: application/json' \
  --data '{"expectedVersion":2}'

# DELETE A TASK: supply its current version; deletion is soft and stops delivery.
curl -X DELETE "https://sales-drone-avinya.firebaseapp.com/api/v1/tasks/$TASK_ID" \
  -H "Authorization: Bearer $SALESDRONE_TOKEN" \
  -H 'Content-Type: application/json' \
  --data '{"expectedVersion":1}'
```

Calls/notes use `POST /leads/{id}/activities`; corrections preserve revisions rather
than overwriting history. Tasks use GET/POST/PATCH/DELETE. Imports use preview, owned
job/error reads and resumable commit actions. People, invitations, settings, devices,
intelligence and token administration are all documented in the same contract.
Successful operations use HTTP 200, with JSON bodies; check the operation schema.

## Pagination, concurrency and errors

Use `limit` 1–100 (default 30), then URL-encode `nextCursor` and send the same filters
until the cursor is null. A bounded column-filter scan may return an empty page
with a non-null cursor. Cursors are signed and bound to member version and filters.
Do not parse or manufacture them. Lead search, stage/source filters and combined
column filters are described in the list operation.

For endpoints that require `Idempotency-Key`, generate a UUID once per logical
request. Operations with `x-idempotency-replay-days` accept the same key and body
for seven days from the original successful write, subject to current authorization.
At the seven-day boundary the same request returns `409 IDEMPOTENCY_EXPIRED`.
A changed body with the same key still returns `409 IDEMPOTENCY_CONFLICT`.
The expired key stays reserved and cannot repeat the original write. Check the
original outcome before submitting a new request with a fresh key. Lead-data
reset retains its separate replay behavior.
For versioned edits/deletion, use the latest `expectedVersion`; a 409 stale response
means fetch and resolve the conflict, not overwrite blindly.

PAT requests are limited to 120/minute per token and 300/minute per owner across
tokens, plus the existing 180/minute mutation budget and AI/domain limits. A 429
includes `Retry-After: 60`. Back off instead of retrying in a tight loop. Last-used
metadata updates at most once per minute. Audit records distinguish Google and PAT
writes using a token's opaque ID, never its secret. Telemetry exports bounded domain
counts, not credentials, token names, customer data or response bodies.

Errors use `{ "error": { "code", "message", "requestId" } }` (optional details).
401 means missing/invalid/expired/revoked credentials or an inactive/non-Admin owner;
403 means insufficient scope/current capability or Google-only operation; 404 also
hides out-of-scope records; 409 covers stale versions/conflicts; 429 is rate limiting.
Use `X-Request-Id` for support, and `X-App-Version` for deployed app identification.
Server error text is intentionally generic. Do not log Authorization or full bodies.

## Rotation and revocation

Create a replacement with the smallest necessary scopes, update the integration's
secret manager, verify a read request, then revoke the old token in Settings. Tokens
are immutable: changing scopes or expiry requires a replacement. Revocation is
irreversible; if a credential is exposed, revoke it immediately and issue another.
Do not submit tokens to public GitHub issues. See [SECURITY.md](../SECURITY.md).

## Workspace personalization

GET and PATCH `/api/v1/ai-settings` are Admin-only Google/App Check operations, not PAT operations. The response includes `version`, `instructions`, `defaultInstructions` and `usingDefault`. PATCH accepts `{ "expectedVersion": 1, "instructions": "Focus on overdue callbacks; use concise bullets." }`; an empty instruction string restores default guidance. Unknown fields/oversized input return 400, insufficient access returns 403, and stale versions return 409. Settings changes invalidate cached AI insights, but do not trigger generation.

`GET /api/v1/field-options` includes `labels`, keyed by stable built-in field ID. Admin PATCH may include a partial `labels` object, for example `{ "name": "Project contact", "zone": "Industry" }`, along with the existing `expectedVersion` and `values` payload. Missing labels retain their current names. Unknown IDs, blank/oversized labels and normalized duplicate built-in/custom names are rejected. Labels do not rename API payload keys, change types or migrate lead records.

## Filtered reports and workspace controls

POST /api/v1/leads/export returns paged projected report data (not a binary file). Google/App Check members need leads:read; PATs require the separate leads:export scope. The workspace must enable exports. The strict body supports columns, filters, stage, source, search, field, cursor and limit (1–100). Follow nextCursor even on empty sparse pages. Cursors bind policy/config versions and column order. Rate: 120 pages/member/minute. Selected field values are never included in audit telemetry. See [Reports](REPORTS.md) for browser XLSX limits.

GET /api/v1/workspace-settings returns version, exportsEnabled, assignedOnly, memberExportsEnabled and memberIntelligenceEnabled to active members (PAT configuration:read). PATCH requires Admin role, members:write, Google/App Check and expectedVersion; PAT writes are denied. assignedOnly defaults true and caps non-admin scope across all surfaces. exportsEnabled defaults true. Individual assigned scope is preserved when the workspace cap is disabled.

The two member flags default to true and apply to non-Admins. An older PATCH
that omits either flag preserves its saved value. `GET /api/v1/me` exposes the
caller’s effective `member.leadFeatureAccess` booleans for browser controls.
The workspace-wide report switch must be on for everyone. Non-Admins can export
when their setting is `allow`, or when their setting is `inherit` and
`memberExportsEnabled` is true. An explicit `deny` blocks exports. A denied
request returns `403 EXPORT_DISABLED`. Admin PAT exports still require
`leads:export` and the workspace-wide switch.

`PATCH /api/v1/members/{uid}` accepts optional `leadExportAccess` as `inherit`,
`allow` or `deny`. Existing memberships and invitations use the workspace
default until an Admin saves an exception. Omitting the field preserves the
saved choice. The route requires Admin role, `members:write`, Google/App Check
and the current `expectedVersion`. PATs cannot edit membership. Export pages
recheck current membership and effective lead scope. The existing member audit
records the changed setting key.

AvinyaIntelligence access gates dashboard insights, score reads and refresh,
automatic reminder analysis, Lead Assistant, and AI-assisted Lead Hygiene.
Insight and score requests return `403 INTELLIGENCE_DISABLED` when off.
Assistant and Hygiene AI routes continue to check their individual grants.
The ordinary dashboard, manual reminders and standard Hygiene scans remain
available under existing grants.

The v1.6.1 lead blade layout reuses existing stage/assignment/journey operations and permissions. Resizing is a local presentation preference, not a new API or workspace grant. Stage updates need leads:edit; assignment writes retain assignments:write and expectedVersion.

The `/leads/{id}` browser route opens on All. The API remains authoritative
for access to the lead, its activity, and its shared tasks. Review filters
loaded analysis states.

Inline comment entry uses the existing POST lead activities operation, including expectedVersion, activities:write and Idempotency-Key. Uncertain retries retain the same payload/version/key; editing text starts a new attempt. No permission or API contract expansion is introduced by the UI maintenance.

### Lead activity views

Comments and Calls select notes and call entries from the authorized, paginated
`GET /api/v1/leads/{id}/activities` result. All combines those activities with
lead-linked tasks from `GET /api/v1/leads/{id}/tasks`, including the responsible
member where available. The Tasks tab uses the same shared endpoint. Per-lead
task writes require lead edit access. Unlinked personal reminders retain their
owner-only boundary. The activity and task pages have independent cursors for
earlier records.

## Calendar task ranges (contract 1.44.0)

`GET /api/v1/tasks?view=accessible&dueFrom=2026-12-14&dueUntil=2026-12-21&dueTimezone=Asia%2FKolkata&state=Pending`
returns the same Task page as the shared workspace list. Supply the three due
parameters together for 1–42 calendar days. Include the first local day and
exclude the last. An optional `state` selects Pending, Completed, or Cancelled.
The due range cannot be combined with the weekly completion window.

Use an active Google member session, App Check and `leads:read`. Shared rows
require current lead access. A private reminder is visible only to its owner.
The signed-in member’s scope, timezone, dates, and filters bind the cursor.
The API sorts by stored due instant and task ID. Follow `nextCursor` even on
empty pages. Malformed ranges and cursor mismatches return 400. Existing task
list requests and PAT permissions are unchanged.

## Private iCalendar snapshot (contract 1.45.0)

`GET /api/v1/calendar/snapshot` downloads `salesdrone-tasks.ics` as
`text/calendar` with `Cache-Control: no-store`. An active Google member with
App Check and `leads:read` receives their own pending reminders and assigned
lead tasks due in the next 30 days. The server rechecks lead scope, archives
and outreach suppression. PATs cannot use this endpoint.

Events contain generic summaries, stable opaque UIDs, UTC due instants and
task revisions. The file is a snapshot. Importing it cannot subscribe the
client to future updates. No eligible tasks returns 204. More than 100
indexed candidates returns 413 rather than a partial calendar.
See [iCalendar RFC 5545](https://www.rfc-editor.org/rfc/rfc5545).

## Private profile activity (contract 1.46.0)

`GET /api/v1/me/activity` returns the active Google member’s own
`timezone`, `currentStreak`, `bestStreak` and `days`. The day list contains
dates and counts for the last 13 calendar weeks, including the current week
through today. No URL parameter selects another account. App Check and
current membership apply. PATs cannot read the summary.

Each committed manual lead call and completed shared lead task is counted
on the actor’s then-current local date. Private reminders, imported records,
corrections, automated actions and replayed mutations do not count. Nothing
is backfilled. Earlier dates are preserved when members change timezone.
The current streak counts consecutive active days through today or yesterday.

## Preferences: Book mode (contract 1.13.0)

GET /api/v1/me returns preferences.bookMode (false for missing records). PATCH /api/v1/me accepts optional boolean bookMode together with the existing required timezone and appearance. Omitting bookMode preserves the stored value; false explicitly disables it. This additive field changes no role or capability. Only the verified active Google/App Check caller can update their own preferences; Personal Access Tokens cannot use this route, and uid/owner fields are rejected. No new endpoint, token scope or lead access is introduced. Book mode is independent from light/dark/system. Tests: book-mode.test.js and the real Auth/Firestore emulator scenario cover persistence, old-client omission, isolation, invalid payloads and denied access.

## Settings audit side effects

Saved net changes through existing configuration/preferences, member/invitation, token and device routes atomically attach settingsChanges metadata to the existing server audit and enqueue safe Dynatrace audit events. Invitation acceptance participates as well. These internal side effects change no request/response schema, role, PAT scope or API version. Failed/denied/no-op/replayed changes do not emit duplicate success changes. No audit-read endpoint is introduced; direct client Firestore access remains denied. See [coverage, data exclusions and delivery semantics](SETTINGS-AUDIT.md).

## Personal interface font (contract 1.14.0)

`GET /api/v1/me` returns `preferences.fontStyle`, default `standard`. `PATCH /api/v1/me` accepts optional `fontStyle`: `standard`, `inter`, `source-sans`, or `lora`, alongside the existing required `appearance` and `timezone`. Omission preserves the stored value; invalid/null values and arbitrary font URLs are rejected with 400.

Example body: `{"timezone":"Asia/Kolkata","appearance":"system","fontStyle":"inter"}`. This remains an active-member, self-service Google JWT + App Check operation. Unapproved identities and PAT writes are denied; no new token scope is added. Book mode is independent and does not overwrite fontStyle. Successful net changes commit an appearance audit with the changed key `fontStyle`; values are excluded from exported telemetry. See [font behavior](FONT-CHOICES.md).

## Personal display scale (introduced in contract 1.15.0)

GET /api/v1/me returns preferences.displayScale, defaulting to 100. PATCH /api/v1/me accepts optional numeric 85, 90, 100, 110 or 125 alongside the existing required timezone and appearance. Strings, arbitrary numbers and non-finite values are rejected. Omitting displayScale preserves the saved value. From app 2.0.1, the UI applies the saved percentage on phones, tablets and desktops while retaining usable touch targets. Older app versions restricted it to fine-pointer desktops. The preference schema, route and permissions have not changed. This is a personal setting, not a workspace policy. Google JWT plus App Check and current active membership are required; the caller can edit only their own preferences. PAT access remains denied with no new scope or endpoint. The committed appearance audit exports the changed key displayScale without the value. Tests: functions/test/display-scale.test.js and the real Auth/Firestore emulator preference scenario.

## Batch edits and private lead files (contract 1.16.0)

POST /api/v1/leads/batch/preview and POST /api/v1/leads/batch accept {items:[{id,expectedVersion}],changes:{...},assignedToUid?:string|null}. The selection is explicit, unique and limited to 25. Preview writes nothing. Apply requires a UUID Idempotency-Key and runs atomically with current membership, lead scope, expected versions, field definitions and target validation. One failure rejects the whole batch. Replays reauthorize every lead. Allowed changes: stage, source, company, jobTitle, location, zone, legacyStatus, tags and merged customFields. Identity/contact, conversation, suppression and repair fields are excluded. No-op leads retain versions. Assignment needs assignments:write, cancels pending tasks and queues new-owner notifications. PATs require the new leads:bulk-edit scope and additionally assignments:write when assigning.

POST /leads/{id}/attachments reserves metadata {name,size,contentType} with a UUID Idempotency-Key. PUT /leads/{id}/attachments/{attachmentId}/content sends raw application/octet-stream bytes; only the reserving user can complete it. GET /leads/{id}/attachments lists Ready metadata with limit/cursor. GET the content path returns forced binary download with no-store/nosniff, never a public redirect. DELETE /leads/{id}/attachments/{attachmentId} takes {expectedVersion}; it immediately hides access and schedules byte cleanup. Read needs leads:read; writes need leads:edit. PAT scopes are attachments:read and attachments:write, intersected with current owner capability/scope.

8 MiB per file, 50 active/pending per lead; one-hour reservation expiry. Filenames cannot contain paths/control characters; declared size, extension/type and byte signatures must agree. Uploads are immutable; identical byte retries succeed. Recheck authorization after Storage I/O, before Ready commit or binary response. Metadata list excludes objectPath/checksum. Removed files have no app restore endpoint; expired pending and deletion work retry through the existing worker. Errors include 400 invalid file/fields, 403 capability/token, 404 unavailable scope/resource, 409 stale/version/quota/expired upload, 413 oversized binary, 415 wrong transport type, 429 mutation rate and 503 storage unavailable. Tests: bulk-and-files.test.js and real Auth/Firestore/Storage integration. See [file architecture](ATTACHMENTS.md).

Batch resource budgets also cap aggregate cancellation at 200 pending tasks and serialized old/new/task data at 2 MiB. Exceeding either rejects the whole batch; select fewer leads.

## Archived lead collection (contract 1.17)

GET /api/v1/archived-leads returns a Lead page with limit (1–100, default 30) and signed cursor. Requires leads:read, current active membership and effective assigned/all scope; PAT uses the existing leads:read scope. No stage/search/filter parameters are accepted. ArchivedAt is optional for historical records. The active /leads collection still excludes archives.

### Admin lead-data reset

GET /lead-data-reset returns active/job status. POST /lead-data-reset/preview returns an owner-bound, ten-minute preview and approximate counts. POST /lead-data-reset requires previewId, confirmation=DELETE ALL LEADS and UUID Idempotency-Key. POST /lead-data-reset/{id}/resume requires expectedVersion and only accepts Blocked work. All are Google/App Check Admin-only with members:write; PAT denied. Accepted jobs are not cancellable; the worker waits five minutes then cleans bounded batches. Domain mutations return 503 LEAD_DATA_RESET while active. Old request results become expired tombstones and return 409 RESET_REQUEST_EXPIRED. See [scope and recovery](LEAD-DATA-MANAGEMENT.md).


### Field visibility (contract 1.18.0)

`PATCH /api/v1/field-options` accepts `hiddenFields` for standard field IDs except
`name` and `enquiryDate`, including `phone`, `email`, `countryCode`, `stage`,
`comments` and workflow/report labels. At most 25 entries are accepted; unknown
IDs and hiding both `phone` and `email` return 400. This replaces the visibility
list, so use `[]` to restore all fields. Admin Google/App Check and `members:write`
remain required; PAT writes remain denied. `expectedVersion` rejects stale saves.

Visibility removes controls from enquiry entry and available configurable columns,
filters and new reports where applicable. It does not erase lead values, alter API
lead fields, hide every record header, or disable workflow/suppression actions.
New enquiries with hidden `stage` still default to `New`. Hidden `countryCode`
uses the first configured code in the manual form; edits retain existing values.
Name/date and a phone or email remain required by the unchanged lead-save policy.
Settings changes retain the existing transactional key-only audit/outbox.

## Collaborative imports (2.3)

Contract 1.19.0 adds GET /imports; GET /imports/{id}/rows and /report; POST /imports/{id}/plan, /review and /refresh; PATCH /imports/{id}/rows/{index}; DELETE /imports/{id}. Preview opts into reviewed:true; reviewed commit requires expectedVersion. Optional imports:read/write/share never replace lead scope/create/edit checks. New routes require Google/App Check; PAT allowlists stay unchanged. Import mutations have independent 180/minute route-template buckets. See [Imports](IMPORTS.md) for schemas, cursor bounds, retention and recovery.

## API and deployment hardening (2.3.1)

Contract 1.19.1 uses strict ArchiveInput (positive integer expectedVersion, no unknown fields). Missing/invalid archive input returns 400 VALIDATION; stale valid versions remain 409. Malformed JSON returns BAD_JSON (400); endpoint body-size failures return PAYLOAD_TOO_LARGE (413). Messages never echo body contents. Lead-creation DUPLICATE errors omit IDs universally. Existing reviewed import matching remains authorized and detailed. Binary PUT accepts attachments:write PATs and still rechecks current token, membership and lead scope after storage writes.

## Archive transition history

Archive retains the strict versioned input and existing permissions. A successful first transition writes a `change` activity (`Lead archived`, actor UID and timestamp) in the same transaction. An already-archived lead with the current version returns OK without another activity. Stale versions still fail. Archive currently cancels all pending linked tasks; #15/#21 track the unresolved cancellation policy. The archive browser is read-only; restore remains #4.

The managed Functions Framework can reject malformed JSON before this Express application executes. Its outer-runtime HTML 400 is tracked in #30; local parser tests do not establish production JSON error envelopes.

## Exact match column filters

Use `op: "exact"` for source, stage or an available custom choice field (`cf_*`). Multi-select matches any stored choice literally, including legacy single values. Multi-select predicates follow the bounded, scoped scan and can be combined to require multiple choices. This additive option compares saved strings literally, including case, spacing and Unicode; existing `equals` is unchanged. Unsupported fields/types return 400 FILTER. Exact single-value predicates are sent to Firestore along with archived/assignment scope. Indexed exact queries use descending document-ID order. Signed cursors support both indexed and residual conditions. Continue sparse pages until nextCursor is null. Export uses the same filter semantics and permissions. No lead migration or new permission is required.


### Multi-select lead fields

Admins can create a field with `type: "multiSelect"` using `PATCH /field-options`, or convert an active `select` field in place with the same ID. Lead create, edit, bulk changes and read responses accept up to 30 distinct configured choice strings in a `customFields` array. A legacy scalar remains a valid single choice. Required fields need at least one choice. Existing retired choices may be kept on the same lead. Multi-select supports Exact match, Equals, Contains, Starts with, Empty and Not empty filters. The existing bounded residual scan evaluates any selected choice; this change adds no index or permission.

## Import field setup and personal dashboard grouping

The import UI accounts for all populated workbook columns. Existing mapped columns and chosen comment columns retain their paths. Admins review unmatched column names, then create/reuse optional text fields through existing GET/PATCH /field-options before POST /imports/preview. Field setup uses current expectedVersion and preserves all current fields/choices/labels. It is separate from import commit: fields persist even if preview fails or the import is cancelled. Active custom fields are capped at 30 and source files at 40 columns. Empty columns are skipped; duplicate/blank headers get explicit positional names. Non-admin import access does not grant schema writes. Import previews/commit/replay/source baselines retain custom values and skip blank updates. A hidden Sales stage does not require enquiry-status mapping or reset workflow on status-only updates; explicit valid stage mappings still work.

PATCH /me accepts partial personal preferences, adding dashboardField (default auto). Existing omitted keys remain saved, including older clients. Google/App Check active-member self scope only; no PAT support. Select stage, legacyStatus, source, zone, location or an available cf_* text/select field. Hidden/retired/unsupported fields return 400 DASHBOARD_FIELD. GET /me defaults dashboardField; GET /dashboard adds visualization with requested/effective field, fallback, availableFields and normalized scoped groups. Unavailable saved choices fall back without an implicit preference write. Groups cover scanned authorized leads; 20 visible groups plus a summed Other values bucket preserve totals. Aggregate and >400-character labels have no direct drill-through. Missing values use Is empty; other groups use existing Equals. Stage aggregates, KPI definitions and AI context remain compatible and unchanged.

### Import status destination

Reviewed ImportInput adds optional statusField. The new browser default is legacyStatus (the existing Enquiry status field); none retains original text without another mapping. Active category fields and custom text/dropdown fields can be selected. Hidden/retired targets return STATUS_FIELD; a target already populated by a mapped column returns a row STATUS_COLUMN error. Configured dropdown/stage targets need valid choices for every status (STATUS_MAP). Text/Enquiry status defaults keep the original value; explicit remapping changes only that target. Source workbook text is retained as sourceStatus in authorized row details and follows existing explicit-Admin deletion retention. Non-admin schema permissions remain unchanged. New target selection requires reviewed mode; legacy HTTP clients omitting statusField retain the old stage-mapping behavior, and existing jobs keep their already prepared rows. Explicit stage columns remain independent; default status-only updates do not reset workflow stages.

The browser lists every compatible active status destination, including targets with existing workbook mappings. It blocks preview until direct-column conflicts are resolved and prevents reviewed additional fields from reusing the selected target ID before any schema write. Unused source columns still require field review or explicit exclusion. This UI preflight does not change ImportInput, STATUS_COLUMN policy, roles or API 1.21.0.

Lead-data mutations, including import preview/resume, temporarily return HTTP 503 `LEAD_DATA_RESET` during workspace cleanup. The fixed response explains that cleanup must finish in Settings; `Retry-After: 60` advises a delay without promising completion in that interval. No import is created by a blocked preview. Error shape, Google/App Check and capability checks are unchanged; unrelated 5xx messages remain redacted.

PATCH /leads/{id} permits existing shared normalized contact keys during unrelated stage/detail edits; only newly acquired keys owned by another lead are rejected. Index updates remain atomic and expectedVersion/current scope remain mandatory. Personal dashboardField=stage is accepted even when stage is hidden in forms. Automatic fallback and import status-destination availability remain unchanged; API 1.21.0 shapes are unchanged.

Stage writes use current Admin field-options values, including replacement/custom choices. Invalid or retired newly selected values remain rejected; unchanged legacy values remain readable. Refresh workspace reloads field configuration for another session’s changes.

## Lead research (API 1.22.0)

See [the versioned feature contract](LEAD-RESEARCH-CONTRACT.md). Hygiene and Assistant routes require Google/App Check and explicit feature grants intersecting leads:read/current scope; Admins receive defaults. No PAT scope is added. Creates require UUID idempotency keys, mutable artifacts/settings use expectedVersion and history/results use bounded owner-bound cursors. Histories are private and retained until explicit deletion; stale source/policy/configuration results are hidden. Exact monthly counts use recorded distinct transitions and expose incomplete import history. Indexing is off until an Admin enables it.

## Restore and correction policy (1.23.0)

POST /api/v1/leads/{id}/restore accepts expectedVersion and returns the retained lead.
Requires leads:edit and current scope; integrations use the existing leads:archive
PAT scope. Restoring preserves suppression, stage and assignment, adds one attributed
activity/lifecycle event and never restarts cancelled outreach. A newly acquired
conflicting contact returns 409 DUPLICATE. Repeating with the current active version
returns the record without another restore event. An accessible archived-only match
on lead creation returns DUPLICATE_ARCHIVED; inaccessible matches stay generic.
Activity corrections additionally require the original actorUid or Admin. Historic
entries without an author are Admin-only. Current lead access is always required.
Archive and all reassignment paths cancel Pending outreach only; administrative
reminders retain state and remain subject to current delivery eligibility.

The supported Hosting API now uses [the ingress transport](API-INGRESS.md) before
Firebase's managed parser. Syntax/strict JSON failures return 400 BAD_JSON, and
bounded payload failures return 413 PAYLOAD_TOO_LARGE, with no-store and request/app
version metadata. Native provider URLs and platform HTTP/network hard-limit errors
remain outside this normalized Hosting contract. No authentication is bypassed.

## Compound Assistant answers (1.24.0)

Completed answers may contain `parts` (one to four independent answer objects). Each part carries its own count, current-access coverage, grouping, sources or focused clarification. `GET /api/v1/lead-assistant/requests/{id}/leads?part=0` selects the zero-based result set; valid indices are 0–3 and must exist. Omit part for existing single-answer requests. Non-list or stale results return 409; invalid part returns 400. Signed cursors are bound to identity, source epoch, request and selected part. Membership, field/outcome settings and task-source checks apply to the whole answer. No source mutation is available.

## Current lead context in task lists (1.26.1)

GET `/api/v1/tasks` adds an optional `lead` summary containing only `{id, name, company}`, or null for personal reminders. The summary is joined from current lead records after recipient and current lead-scope checks, independent of the browser’s paginated Leads collection. Unavailable/out-of-scope linked tasks remain excluded. Cursor, page bounds, ordering, permissions and errors are unchanged; other Task responses may omit the summary. The existing PATCH task operation still requires the current version and task owner, and atomically replaces versioned reminder delivery work. UI rescheduling forwards its stable idempotency key. No contact details are added to this summary or telemetry.

## Shared lead work and Assistant business reads (1.26.1)

`GET /leads/{id}/tasks` requires `leads:read` and current lead scope. It uses bounded signed-cursor pagination and optional state, returning current responsible member id/name plus `sharedLeadContext` and `canManage`. It never includes unlinked personal reminders. `PATCH /leads/{id}/tasks/{taskId}` requires `leads:edit`, current lead scope, expectedVersion and Idempotency-Key. Supply either state Completed or a new dueAt (optional timezone). It only changes Pending tasks belonging to that lead; stale versions conflict and terminal tasks return TASK_FINISHED. Shared editors cannot delete, retitle or reassign another recipient's task. Existing /tasks remains recipient-oriented and notification delivery is unchanged.

Assistant queries still require Google membership, assistant:query and current lead access. The model proposes a static read plan; the server authorizes each source record and validates fields, literal filters, dates and projections. Supported sources are lead tasks (not personal reminders), notes, calls, recorded stage transitions, import job summaries (imports:read plus existing job sharing), the requester's Hygiene reports (hygiene:read), Ready attachment metadata (not file bodies), and current score views. Existing lead-field counts and note RAG remain available. Exact scans page 100 records at a time, capped at 25,000 source records; reaching that limit is explicitly Partial. Up to 100 groups plus overflow are reported. Matching-record pages reauthorize source versions and return only server-owned links. Source/access changes invalidate saved answers. No credentials, private chats, account records, original workbooks or arbitrary collection queries are exposed to Gemini.

Contract 1.26.1 corrects Swagger parameter declarations for shared lead tasks: GET exposes limit/cursor/state and PATCH exposes the required UUID Idempotency-Key. These inputs were already enforced at runtime; no route, permission or task behavior changed.

Shared task pages order by dueAt then id; production deployment requires leadId/dueAt/id and leadId/state/dueAt/id composite indexes READY. The emulator does not enforce these production indexes.

## Accessible Tasks view (1.27.0)

GET /tasks?view=accessible is an opt-in Google/App Check member view. It returns lead-linked tasks within current lead scope plus the requester's own personal reminders. Omitted view preserves the existing recipient-only API default; PATs cannot opt in and receive GOOGLE_REQUIRED. Unknown views return TASK_VIEW (400). Existing limit (1–100), state, leadId and signed cursor apply. The server scans at most limit+1 task records per page, batch-checks current lead access and projects minimal lead/responsible names. Sparse empty pages can still have nextCursor; continue until null. AES-GCM encrypted continuation tokens reuse the server cursor secret; private scan dates/IDs are not readable. Tokens bind view, scope, identity, membership, filters and dueAt/id ordering. No total of hidden work is returned.

Rows include responsible {id,name}, lead {id,name,company} or null, canManage, canEditOwn and sharedLeadContext for linked work. Lead editors complete/reschedule through the existing lead-scoped PATCH with expectedVersion and a stable UUID retry key. Only recipients with tasks:write retain legacy title/delete/cancel controls. Own personal reminders require tasks:write to manage. Notification delivery recipients do not change. The main screen uses server action flags; stale access is rechecked at mutation time.

Production queries require tasks indexes dueAt/id and state/dueAt/id, alongside the existing lead-filtered variants. Firestore emulator tests do not establish production index readiness.

## Team and assignment reporting (contract 1.28.0)

Admin-only GET `/team`, GET `/team/members/{uid}/activities` and GET `/lead-assignees` require Google/App Check; PAT access is denied. The [Team contract](TEAM.md) defines UTC windows, original-author attribution, task responsibility, bounded totals, encrypted feed pagination, scope/revocation and limits. GET `/leads` and POST `/leads/export` accept Admin `assignedToUid` with reserved `__unassigned__` for null assignment. No new mutation or access grant is added.


### Portal readability

The API portal always uses a light Material 3 surface, including code examples,
regardless of device appearance. Endpoint paths, filter values, parameters, schema
tabs and authorization fields use paired surface/text colors. The main workspace
keeps its separate appearance preferences. Portal CSS is ID-scoped to outrank
Swagger defaults, including the OpenAPI 3.1 JSON Schema renderer and SVG paths.
After a Swagger upgrade inspect expanded operations and the Authorize dialog,
not just the introductory card. See [the portal review](API-PORTAL-REVIEW.md).
This presentation change adds no API, permission, stored preference or business event.

## Read-only MCP clients

Use [the npm MCP adapter](MCP.md) for local stdio tools over the same HTTP API. New explicit PAT scopes `team:read` and `people:read` allow Admin Team reports/activity and the minimal id/name/active directory; they never grant people/security administration. Existing Google sessions still require members:write. New scopes are opt-in; existing tokens are unchanged. `GET /leads/{id}/tasks` accepts tasks:read under current lead scope; `/tasks` stays recipient-oriented. Supply read-only tokens and preserve sparse page continuations. Team is recorded work, not presence or an employee rating.

### Contract design for API and MCP clients

Design bounded, indexed list and search operations with validated filters, minimal projections and stable cursor order. Keep exact aggregates, current snapshots and historical transitions distinct. Describe date bounds, scope and incomplete coverage in the response schema. Do not make clients walk a full list to compute a count that the server can answer with an authorized aggregate. Preserve stable error codes, Retry-After, idempotency and version checks. See [MCP tool design](MCP.md#designing-cost-effective-tools) and [operation budgets](FINOPS.md).

Personal appearance preferences on GET/PATCH /api/v1/me include the optional
`accentPalette` allowlist and additional font choices. Saved preferences are
self-owned. Older clients can omit the new fields and retain the saved choices.

## Workspace email and digests

- Admins read or update /api/v1/email/settings, preview synthetic templates,
  queue controlled tests and read bounded /api/v1/email/deliveries pages. Test
  sends and invitation resends require Idempotency-Key and are rate limited.
- Members read and write only their /api/v1/email/preferences. Versioned writes
  validate an IANA zone, weekday and local time. PATs cannot use email routes.
- /api/v1/email/receipts/resend authenticates the original request bytes through
  Resend’s Svix headers. Uncompressed bodies are limited to 32 KiB.
- Browser users with lead edit and assignment permissions can supply recipientUid
  for a shared task or PATCH /api/v1/leads/{id}/tasks/{taskId}/assignment with
  expectedVersion and Idempotency-Key. The recipient needs current lead read
  access. Personal reminders and PAT task creation keep their existing semantics.
- GET /api/v1/tasks supports an optional local week with from, until and tz
  for the signed-in member’s accessible Completed lead tasks. The exclusive
  until date is seven days after from.

Admins can edit active custom field types and send an independently ordered `headerFields` array in the versioned field-options PATCH. The `phone` type accepts local and international numbers as strings. Type changes keep previously saved values, and edits validate the replacement value. The lead header stage control uses the existing versioned lead PATCH.

### Email Beta message formatting

Compose and reply accept an optional `html` field of up to 48,000 characters.
The required `body` field is retained for text-only clients. For rich messages,
the server derives the delivered text alternative from sanitized markup.
Thread detail can include sanitized `html` alongside `body`. List items may
include a 160-character `preview`; full message bodies are only in detail
responses. Every request applies current lead access and the existing Beta
policy. The renderer is pinned to the queued message for retries.

## Shared lead avatars

Lead detail and authorized lead-list projections include nullable `avatarId`. Authorized linked lead summaries can include an optional `photoId`. Read its private attachment through the authenticated content endpoint. The shared photo takes precedence over icon preferences.
Use `PATCH /api/v1/leads/{id}` with the current `expectedVersion` and an ID from
`sd-01` through `sd-25`. Null selects the automatic icon. Omission preserves the
selection. Send a UUID `Idempotency-Key` for replay and reconcile uncertain
responses with a fresh authorized detail read. An archived lead must be restored
before editing its avatar. See the [shared contract and rollout](LEAD-AVATARS.md).

## Calendar subscription (contract 1.47.0, gated by environment)

GET /api/v1/calendar/subscription returns enabled, active and version (initially 0).
POST the action create, rotate or revoke and expectedVersion to that path with a
UUID Idempotency-Key. Both require Google sign-in, App Check and active leads:read.
Conflicts return 409. Only the initial successful creation or rotation returns
a private url. Read status after a lost response and replace a lost link.
Status and replay never reveal the URL. Revoke remains available while paused.
The environment’s privacyVerified flag must be exactly true. Otherwise enabled
is false, create and rotate return 404, and even conditional feed requests
return 404. A stored link may still be active for revocation. A 429 response
includes Retry-After in seconds. Signed-out management requests return 401.

Providers use GET or HEAD on the issued HTTPS URL with no extra credentials.
No queries, request bodies or writes. The fixed ingress for each environment strips
the path credential and forwards a proof to the fixed calendar feed handler.
Expect 200 text/calendar (including an empty calendar), 304 for a matching
ETag after fresh access checks, 404 for unavailable links, 413 above the snapshot
limit or 429 on throttling. The snapshot window and event privacy rules apply.
Never reuse a validator across subscriptions. After rotation the old address
returns 404, even with a previously valid validator. On activation, import the
link as a subscription. Importing a downloaded file creates a separate copy.
