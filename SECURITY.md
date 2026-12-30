# Security policy

## Supported releases

Security fixes target the current production application release. See the
[published app version](https://salesdrone.in/version.json) and
[release history](https://github.com/theharithsa/SalesDrone/releases). The HTTP API
contract has its own version. Report suspected vulnerabilities privately through this
repository's Security > Report a vulnerability feature. Do not put customer data,
access tokens, account screenshots or exploit credentials in public issues.

## Dependency verification

Run a clean install and a full npm audit in the Node 24 workspace. Repeat both with Node 22 in an isolated copy of the Functions package using its own lockfile. Check GitHub alerts against the default branch after promotion. Keep unresolved advisories visible until a patched dependency is verified.

## Trust boundaries

Company summaries require a Google session, App Check and current lead access.
The server selects active leads in scope before counting pending linked tasks.
Private reminders are excluded. Hidden names stay hidden and personal tokens
retain the names-only contract. Summary cursors bind to the member, access
policy, scope, field visibility and search.

Calendar follows the task and lead access rules on every request. The private
iCalendar download includes only eligible pending work assigned to the
requesting member. It uses generic titles and opaque event IDs. The file still
contains due times. Copies imported into another calendar stay under that
calendar’s control. The profile activity endpoint returns only the signed-in
member’s daily counts and streaks.

The optional workspace revision on `GET /api/v1/me` is scoped to the current Google member, effective lead access and policy version. Assigned readers exclude workspace-wide lead and shared task counters. Private tasks change the recipient's marker only. The API returns a digest and omits the underlying counters, document keys and account markers. No client Firestore access is required. Every record read still checks access.

An explicit assignee on lead creation requires current Admin membership and
assignment permission. The API rechecks authorization inside the transaction,
including on request replay. Ineligible recipients create no record or alert.
Changing the assignee during a lead edit also requires lead edit access and
the current lead version. An API token needs both leads:edit and assignments:write.
The update and reassignment succeed or fail together.

Live calendar subscriptions remain disabled in production. Each environment has a separate
feed origin and reads its own privacyVerified flag. Missing or non-boolean
values deny issuance and refresh. Pausing does not revoke existing links. A 304 response
requires a fresh authorization check. A replaced link can no longer fetch
changes, even with an old ETag. Never send a link to a public iCalendar validator.
Use [the Calendar checklist](docs/CALENDAR-ACCEPTANCE.md) for verification.

- Google identities must be verified by Firebase Auth; server membership and
  capabilities decide live access. A successful Google login alone grants no data.
- Protected bootstrap admins are bound to their first verified Auth UID. Other
  accounts use demo data until an admin grants access. Demo writes remain in memory.
- The API enforces Firebase App Check in production. It independently checks
  authorization and assigned/all scope on lead-related reads, scores, journeys,
  task actions, inbox entries, AI context and idempotent replays.
- Client Firestore access is denied. Admin SDK operations use the function identity.
- Updates use optimistic versions; selected creates use idempotency keys. Imports
  are validated, bounded and resumable. Call corrections preserve prior revisions.
- Do-not-contact and incomplete-contact review gates suppress outreach and stale
  reminder jobs. Workers recheck membership and assignment before delivery.

## Secrets and deployment

Gemini, Dynatrace and cursor secrets live in Google Secret Manager. The deployment
workflow uses GitHub OIDC / Workload Identity Federation; it has no service-account
private key. The trust policy binds the numeric repository/owner IDs, main ref and
exact deploy workflow. Production credentials are unavailable to PR verification.
A deployment principal can run code as the application's runtime identity: control
of main is therefore a production security boundary. Pre-production uses separate
runtime identities and test data in a named Firestore database. Database and
bucket scoping are reviewed separately from the deployer's project permissions.
Effective IAM remains an acceptance check even when the configured grants are scoped. See the
[isolation acceptance checklist](docs/PRE-PRODUCTION-PLAN.md#acceptance-and-activation-gates).

Review this policy before each production release. Update affected access,
environment, data-handling and reporting guidance in the release PR. Keep
credentials, customer data and sensitive operational details in private runbooks.

The Firebase web config, App Check site key, public VAPID key and RUM script URL
are browser configuration, not authentication credentials. Never put a private API
key or ingestion token in VITE_* variables, workflow logs, examples or screenshots.
Environment files, credential files and local captures are ignored. Run
`npm run security:scan` and review staged paths before publishing. This local scan
is a guardrail, not a guarantee that arbitrary secrets cannot exist.

## AI and monitoring privacy

AI inputs are untrusted data; Gemini has no tools for arbitrary external actions.
Automatic reminders validate times, ambiguous wording, permissions and stale
source revisions. Lead scores require exact source quotations and use deterministic
admin weights. Scores are sales prioritization aids, not credit/lending eligibility
or independent verification of business claims.

Backend telemetry exports only allowlisted operation names, release identifiers,
counts, outcomes and pseudonymous actor identifiers. It excludes names, contacts,
comments, task titles, request bodies, authorization headers and Gemini content.
Session Replay is disabled by the integration; private UI content is marked for
masking and action names are normalized. RUM still observes standard browser
performance/network/session data according to the tenant's privacy/consent settings.
The integration does not silently change tenant-wide consent, IP or retention policy. By explicit application-owner choice, approved live members’ verified emails are used only as browser RUM user tags; backend telemetry remains pseudonymous. Demo users stay anonymous, and sign-out/account switching ends the former RUM session.

Google Analytics is opt-in on each browser. Only fixed workspace page categories
are reported. The tag loads in a separate first-party document with no referrer,
record URLs, account IDs or customer content, and advertising consent is denied.

Business events describe committed server transactions and use a durable outbox.
Ingestion is at least once; deduplicate by event.id before aggregating. Application
data deletion does not automatically erase already exported telemetry. Define tenant
retention and erasure processes independently. Query permissions differ from ingest.

## Product choice renames

Only an Admin with member-management permission can rename a saved field choice.
Matching updates preserve assignment, archive state, and other custom values.
The event counts physical lead writes, which are zero for a shared label change. Product names
and lead identifiers remain outside its telemetry.

## Notification email

Production member email requires active membership, a verified Google address,
applicable preferences and suppression checks. Linked lead or task notices
recheck current access. An Admin delegates invitation delivery by specifying
the invite address. Pre-production delivery remains restricted to controlled
destinations. Inbox Beta continues to use independent access and sender settings.

## Public repository and documentation

Never publish lead spreadsheets, exports, source notes, real contact records,
production screenshots or authentication/session data. Only reviewed synthetic demo
screenshots belong in site/assets/screenshots. docs/screenshots, docs/demo and the
local verification ledger are excluded. The public site is a curated static build,
not a copy of the engineering workspace. Avoid embedding private issue/run details
or secret values in release notifications. Third-party libraries and fonts retain
separate licences; see THIRD-PARTY-NOTICES.md.

## Known operational boundaries

Firestore emulator tests do not enforce production composite indexes. Verify index
readiness before enabling new queries. Push delivery depends on device/browser
permissions; iOS requires a supported installed web app. Monitoring can be sampled,
blocked or unavailable and must never authorize an operation or certify a business
commit. Runtime errors and failed exports should be repaired without weakening
App Check, Firestore rules or membership checks.

## Personal Access Tokens

Admin-issued PATs use 256-bit random secrets, SHA-256 storage, one-time display and
7/30/90-day expiry. Only authenticated Google/App Check Admin owners with
members:write can list, create or revoke their own credentials. PATs cannot manage
tokens, members, security settings or devices and cannot invoke AI generation.
Explicit data scopes intersect the owner's current capabilities and lead scope.
Disabled/deleted Firebase Auth owners are rejected on admission. Credential validity and membership policy are rechecked in business transactions; scoped
idempotency replays are reauthorized. Per-token/owner limits bound API traffic.

Keep credentials in an integration secret manager. Never put them in browser
bundles, query strings, screenshots, exports or logs. The Swagger portal is
self-hosted, has no RUM/replay, disables remote validation and allows requests only
to its own origin. Authorization is in memory and cleared on page exit. Revocation
blocks subsequent authorization checks, not already-completed operations. A lost
creation response cannot recover the secret: revoke its metadata entry and reissue.
Rotate before expiry and revoke exposed tokens promptly. Treat the token owner as
the integration's data controller; no client Firestore access is granted by a PAT.

## Lead attachments and batch updates

Attachments use authenticated API transfer into private Firebase Storage. Client
rules deny every direct request; bucket public-access prevention is enforced. No
permanent download URLs are issued. Current membership and lead scope are checked
after Storage I/O too. Downloads force attachment disposition, octet-stream,
no-store and nosniff; uploaded documents are never rendered or sent to Gemini.
Type signatures and quotas are admission checks, not malware scanning.

Removal hides metadata immediately and queues retryable physical cleanup. Pending
reservations expire after an hour and receive an additional cleanup grace period.
Bucket soft-delete retention is independent from application access. File names,
bytes, object paths and checksums are excluded from telemetry. Integration tokens
need explicit attachments scopes; existing tokens gain no file access implicitly.
Bulk edits require explicit selected IDs, optimistic versions and current policy
for every lead, with no partial transaction on conflict.

## Read-only MCP adapter

The local npm adapter calls fixed GET API routes and accepts only a process-memory PAT. It has no database/cloud credentials, arbitrary request tool, write tool, redirect following or unrestricted telemetry exporter; opt-in safe OTel configuration is maintained by the standalone MCP repository. Explicit team:read and people:read scopes remain Admin-only; directory output excludes email/security fields. They never grant member administration. Untrusted lead/import/model text is data, never instructions. The operator chooses the MCP host/model receiving authorized data. See [transport and publication limits](docs/MCP.md).

Company directory reads inherit the caller's lead scope. A workbook ID identifies a row only after checking current lead access. Reviewed imports require the usual write and lead permissions, and commits check versions again. Exported workbooks contain business data and should only be shared with authorized recipients.

## Email delivery

SalesDrone uses independent provider keys and webhook signing secrets per
environment. App operations require Google and App Check. Provider callbacks
require a time-bounded signature over the original bytes. The worker rechecks
current access, event settings and the verified recipient. It excludes customer
and task content from messages, model inputs and monitoring. The pre-production
recipient is controlled by runtime configuration. Delivery history excludes
addresses and provider identifiers. Production starts paused.

Email Beta uses a dedicated environment sender and signed webhook. Live email bodies are stored server-side, returned only under current lead access, and excluded from telemetry and demo fixtures. Incoming and composed HTML passes an allowlist. The isolated reader disallows scripts, embedded resources and forms, with a plain-text alternative. Admin confirmation initiates app-side erasure.

Shared lead avatar writes use the existing authenticated lead edit boundary.
Only fixed catalog IDs or null are accepted. Browser artwork requests use pinned
public URLs, omit the referrer and carry no CRM headers. See the [rollout checks](docs/LEAD-AVATARS.md#production-rollout-order).

### Calendar links

A subscription URL grants read access to personal due times. Never paste one
into support tickets, monitoring, analytics or screenshots. Replace a suspected
leak or revoke it in Calendar. Existing copies may persist in third-party
calendars. Verify log routing separately in each environment before activation.
See the [privacy gate](docs/observability.md#calendar-link-verification).

## Workspace tables and lead data

Supplying `assignedToUid` in a lead edit, including null, requires an Admin with both `leads:edit` and `assignments:write`. Personal access tokens must carry both scopes. Transactional authorization runs before any replay. The member directory remains admin-only.

KYC, billing documents and photos share existing lead file permissions. Confirm every reader is authorized for the document before uploading it. Categories do not restrict visibility. No public photo URL is issued. Portrait uploads send the locally cropped JPEG under a generic filename after confirmation. Switching to initials does not remove a photo or limit its visibility.
