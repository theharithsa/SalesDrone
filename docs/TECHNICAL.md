# SalesDrone technical guide

This guide describes the **v2.21.0** workspace and **OpenAPI 1.50.0**. Check the
[published app version](https://salesdrone.in/version.json) and
[pre-production build](https://sales-drone-avinya-preprod.web.app/version.json)
separately. SalesDrone by AvinyaTech is part of Avinya Enterprises. The code
uses the MIT license. See the third-party notices for bundled assets and libraries.

## Dependency checks

The workspace lockfile supplies the web build and Firebase CLI. The Functions deployment uses a separate lockfile. The CLI override selects tar 8 for packaging. Both dependency trees use domutils 4 for the HTML parser used in email conversion. Retest packaging, rich email cleaning and plain text conversion when updating or retiring these overrides. Keep the standalone Node 22 install outside the npm workspace so its audit checks the deployed tree.

## Android workspace revisions

The opt-in profile response reuses the transaction that resolves the Google member. The store already reads change counters for lead research. It now distinguishes linked tasks from private reminders and field or scoring changes from other writes. A per-member document under `workspaceRevisions/{hashedUid}` holds a random nonce. A transaction touches each affected member once, including the original and new assignee on reassignment. The API binds these inputs to effective membership, timezone and dashboard grouping before returning an opaque revision. A rollback discards the marker with the business change.

The Android client compares revisions while visible. Direct administrative edits outside these transactions have no marker. A manual refresh or the bounded fallback retrieves those changes. See the [read and write budget](FINOPS.md#android-workspace-cache) and [API contract](API.md#checking-for-workspace-changes).

## Stack and repository

| Layer       | Implementation                                                                             |
| ----------- | ------------------------------------------------------------------------------------------ |
| UI          | React 19, TypeScript 5, Vite 8, Lucide icons, Radix Dialog, responsive CSS                 |
| Fonts       | Self-hosted Figtree as the Astryx Neutral default; Google Sans wordmark; monospace contacts |
| API         | Node.js 22, Express 5, Zod 4, Firebase Admin SDK                                           |
| Identity    | Firebase Auth Google provider, App Check, server memberships/capabilities                  |
| Persistence | Firestore Standard, transactionally consistent writes and service-owned outboxes           |
| Hosting     | Firebase Hosting SPA with a Cloud Run API ingress and immutable fingerprinted assets             |
| Background  | Cloud Functions v2 + Cloud Scheduler, Firebase Cloud Messaging                             |
| AI          | Server-side Gemini structured JSON, validation and evidence grounding                      |
| Import      | ExcelJS in a dedicated browser worker, CSV/XLSX, bounded validated chunks                  |
| Monitoring  | Dynatrace RUM; OpenTelemetry HTTP/protobuf traces/logs/metrics; CloudEvents BizEvents      |
| Delivery    | GitHub Actions, Google OIDC federation, Firebase CLI, GitHub Pages                         |

`apps/web` owns presentation, in-memory demo state and authenticated API calls.
`functions/src` owns policy, validation, domain transactions and workers. `tests`
and `functions/test` hold unit/domain/integration tests. `site` is the curated public
product guide. `assets/salesdrone-guide-illustrations` retains original generated
illustrations. `scripts` contains release, contract, security and operator tooling.

## Module skills and agent ownership

The [module skill catalog](../skills/README.md) covers 29 logical domains and
platform modules. Each entry maps source files, primary API ownership, state,
invariants, diagnosis, tests and deployment impact. The [shared contract](../skills/SHARED.md)
keeps policy and release rules consistent. Project discovery uses .agents/skills,
a symlink to canonical skills/. No global skill installation is performed.

These boundaries support future authorized agent assignments; they do not split
Firebase into independently deployed microservices. Shared router/policy/contracts,
indexes, types and release metadata need one integrator. npm run skills:check
checks discovery, references and complete single-owner coverage of OpenAPI operations
and runs in CI.

## Request and domain lifecycle

A browser obtains a verified Google ID token and App Check attestation. The API
verifies both, resolves active membership and checks the operation capability.
Explicitly supported data routes also accept scoped Personal Access Tokens. Only active Admin users with Google/App Check sessions can issue and manage their own tokens. A token stores a hash, expires within 90 days, and is checked against current owner capabilities/scope and revocation state on every request and business transaction. Google-only routes remain protected by browser attestation. See [the API integration guide](API.md).

Every scoped lead read independently verifies assigned/all access. Business writes
recheck membership inside a Firestore transaction. Expected versions reject lost
updates; idempotency keys bind a logical create to its request fingerprint and
are reauthorized on replay. Domain changes, audit records and bounded telemetry
outbox entries commit together. Exporter/network calls happen after the transaction.

The UI never writes customer data with the client Firestore SDK. Unauthorized
Google accounts see only synthetic demo records. Signing out clears the live UI.
Admin access grants require the intended verified identity and can be revoked.

## Collections and state

Under `workspaces/avinyatech`: leads, activities, activityRevisions, leadTransitions,
tasks, members, invitations, dedupeKeys, imports/importChunks, requests, auditEvents,
settings, leadScores, noteAnalyses, reminderDeliveries, telemetryOutbox, personalAccessTokens and rateLimits.
Private user settings/devices/notifications/insights live under `users/{uid}`.

The reminder worker sends one FCM message per eligible device. Web Push keeps
its one-hour TTL. APNs uses an absolute expiry one hour after the send attempt
and a generic alert without customer names or task content. The app resolves
the existing destination with the signed-in user's access. Device registration,
per-device receipts, retries, Firestore operations and telemetry are unchanged.

Lead contact normalization supports duplicate checks while preserving original
input. Sales stage, call outcome and disposition are separate concepts. Activities
are chronological notes/calls; corrections retain revisions. Imported follow-up
columns become individual historical notes. A lead transition records a real stage
change with a version and timestamp. Existing leads have no invented prior journey;
the current configured stage path is shown separately from known transition history.

Tasks have recipient, kind, due instant, state and optimistic version. Deletion is
soft and prevents pending delivery. Suppression cancels outreach while allowing
administrative tasks. Reminders use the recipient's timezone and enforce DST rules.

## CalendarService

The Calendar reads bounded local due-date ranges through the existing Task
API. Personal iCalendar downloads run an indexed, owner-only application
query and complete the access check inside a Firestore transaction. Snapshot
records contain generic titles, UTC deadlines and stable opaque UIDs. It
uses no scheduler, storage or independent deployment. See [Calendar API](API.md#private-icalendar-snapshot-contract-1450).

## Personal activity streaks

One private summary at `users/{uid}/profileActivity/summary` stores bounded
day counts and historical streak totals. Writes share the successful call
or task-completion transaction, and use the actor's timezone. Profile reads
the summary on entry. No record references, titles, notes or contact data
are stored. The current view computes consecutive active days through today
or yesterday; older counts age out while preserving the personal best.

## AI boundaries

New call comments and lead notes enqueue an analysis tied to activity revision,
owner, assignment and scheduling preferences. A worker extracts a possible dated
next step using structured JSON, then validates evidence and resolves time rules.
Unclear, conditional or conflicting wording needs review. Manually supplied/edited
reminders take priority; stale inference cannot resurrect old work.

Qualification factors are configurable Fit/Intent/Red flags. Gemini extracts exact
quotes; the server computes normalized positive weights minus penalties, clamped to
0–100. Unknown-only evidence is unscored. Cache validity follows lead/rule versions;
weight-only changes recalculate without another extraction. Background scans are
bounded and initial population takes multiple runs. See INTELLIGENCE.md.

Dashboard briefs receive permitted aggregate facts and the user's own outstanding
task context. IDs and cited numeric facts are validated. AI prose remains a
suggestion. Charts are available if inference fails. The funnel uses current stage
counts, including zero/custom stages, and does not claim historical conversion.

## API contract

The generated OpenAPI and `/api/docs` describe operation permissions, request
schemas, response models, errors and cursors. App SemVer and API schema version are
independent. Pagination is bounded; cursors are signed and bound to identity,
membership version and filter context. Private responses are no-store. Examples:

- GET/PATCH leads, POST lead activities, POST corrections, GET lead journey.
- POST selected-column filtered report pages; GET/PATCH versioned workspace export/access controls.
- GET/POST/PATCH/DELETE tasks, owner-only inbox read/unread and device registration.
- Admin grants, members, field definitions/display labels, choices, AI guidance and scoring settings.
- Import preview/commit/recovery, score reads/refresh and dashboard/AI brief.

New APIs should reuse the existing policy/domain layers. No separate MCP surface
is provided; a future adapter should delegate to these contracts rather than bypass
membership, privacy or audit semantics.

## UI behavior

Desktop uses a collapsible sidebar and dedicated lead pages. Mobile uses bottom navigation,
sheets and a Settings section selector. The notification bell opens a focus-managed
overlay without navigation; selecting an item opens the corresponding authorized
resource. Read/unread state persists privately. Escape, outside click and trigger
focus restoration are supported. The legacy notifications URL remains compatible.

The pipeline funnel is a current distribution with count-derived widths and bounded
entrance motion. It can widen between stages. Buttons open a stage-filtered lead list.
Lead journeys emphasize only the current stage; recorded changes confirm actual
movement. Reduced-motion users receive static equivalents.

## Monitoring, deployment and operations

See observability.md for signal contracts, resource identity, privacy, outbox retry,
OTLP transport and verification boundaries. See RELEASE.md for versioning, OIDC,
GitHub Actions, deployment events and rollback. Frontend assets carry the app version
and build metadata. Functions emit X-App-Version and resource service.version.

Production is `sales-drone-avinya`, with Firestore/functions in asia-south1. The
Firebase CLI reads runtime configuration; private keys are Secret Manager bindings.
Index creation is asynchronous: deploy indexes, wait READY, then publish dependent
queries. Hosting route HTML revalidates and content-hashed assets are immutable.
GitHub Pages publishes the curated `site` build independently of Firebase Hosting.

Pre-production uses a separate Hosting site, API and ingress in the same Firebase
project. It uses the `preprod` Firestore database, a dedicated private Storage
bucket, a separate App Check app registration and database-specific membership.
Firebase Auth identities are shared. The single-project design still requires
effective IAM checks. Production promotion goes through `pre-prod` to `main` and
rechecks both the tested source tree and milestone acceptance before deployment.
See [the environment checklist](PRE-PRODUCTION-PLAN.md#acceptance-and-activation-gates).

## Local development and tests

Use Node 24.15.0 or later in the Node 24 series and Java 21. Run npm ci, npm test, npm run check and npm run build.
`npm run test:emulator` uses demo-salesdrone with real emulated Auth, Firestore,
transactions and deny-all client rules. For browser tests run the emulators plus
Vite with VITE_USE_EMULATORS=true and RUM disabled. Use synthetic accounts/data only.
Never attach production data or telemetry credentials to a rehearsal. See SETUP.md
for Firebase setup and SECURITY.md for deployment trust boundaries.

Release readiness is the cross-module completion owner. Shared settings catalogs generate the full reference, and skill-tree.json routes prompts to the module catalog. CI validates impact plans and retains post-deployment/telemetry acceptance separately from manual and tenant-query evidence. See RELEASE.md.

## Lead detail, Companies and workbook updates

The lazy Import enquiries route loads Astryx controls and theme CSS. It uses the same browser worker, readiness checks, versioned requests and saved job cursors. Rendering the route adds no database reads or writes.

Lead links open the full `/leads/{id}` page. The default **All** view combines
scoped activities and lead-linked tasks, ordered by creation time. It shares the
lead task page with the unfiltered **Tasks** tab and offers separate continuations
for older task and activity pages. The first task page reads up to 51 task records
and 50 responsible-member records plus the scoped lead lookup. Unlinked personal
reminders remain private.

**Companies** groups active, accessible leads by normalized company name. Open a
company to return to Leads with its company filter applied. Creating an enquiry
from that company prefills the company name and uses ordinary lead creation
permissions. Company lookups and lists use bounded pages and the current
workspace or assigned scope. The web directory requests the optional
[company summary](API.md) and combines adjacent pages by company key. A
summary cursor seeks by company key and lead ID. The existing lead and task
indexes support these reads. No company records or stored counters are created.

**Excel** writes the stable lead ID and optimistic version alongside edited
fields. Review uses those identifiers to preserve identity, compare current
values, and surface intervening edits. An empty imported cell preserves the
saved value. Sales stage uses the workspace's current choices. A Multi-select
cell encodes its labels as a JSON string list, so commas inside labels round-trip.
An explicit empty list clears an optional value. Dropdown-to-Multi-select
conversion saves only the field configuration and reads existing scalar values
as one selection. See [the workbook guide](IMPORTS.md) and [the contract](API.md).

Product handbook JSON generates the Markdown and public HTML. Release evidence
lists synthetic screenshot files, measured viewports and content hashes.

Settings mutations also persist per-control `settingsChanges` and atomic, chunked `settings.audit.committed` outbox records independently of OTel availability. Accepted export emits an allowlisted `settings.audit.delivered` log; values and secrets are excluded. See [settings audit coverage and delivery](SETTINGS-AUDIT.md) and the dedicated [Book mode module skill](../skills/salesdrone-book-mode/SKILL.md).

The [testing guide](TESTING.md) documents the bounded QA runner and 23-module case catalog. The runner writes sanitized step status/timing in ignored test-results, stops on failure and never deploys. Display-scale preferences use the existing /me transaction/audit; the compact header shares the score-details fetch instead of starting another poller. Scale-aware blade resizing converts viewport coordinates into layout coordinates.

Lead batch preview/apply lives in bulk-leads.js and shares transactional stage/assignment/notification behavior. Attachment metadata is in leadAttachments; bytes live in the private Firebase Storage bucket. The existing reminders worker performs bounded expiry/deletion cleanup after reminder dispatch. Storage clients are deny-all; authenticated API routes mediate every read/write. See [the file architecture](ATTACHMENTS.md).

## Material 3 presentation architecture (v2)

The application imports only the owned Material stylesheets from `src/material/`.
Role tokens map colours, typography and personal preferences; controls own filled
forms and native-select enhancement. Legacy v1 styles remain unimported. The
resizable inspector uses a named size container so narrow action bars become
accessible icon-only rows. Full records independently size details and activity.

Leads use the existing version 1.16 API and scoped cursor, up to 30 results per
request. The footer observes bottom proximity; one automatic attempt per cursor,
explicit retry, an append lock and identity/navigation epochs prevent request
storms or stale appends. Pages deduplicate IDs. Appending preserves selected
unchanged rows; query changes reset selection. Demo mode reveals 96 fictional
records incrementally; reports still use all matching records.

Development-only review HTML and fictional admin/form fixtures are separate Vite
entries, excluded from the production bundle and checked by check-design-build.
They have no live data transport and cannot generate real tokens or grant access.

### Archives Settings (2.1)

Archive is retained state, not physical deletion. Settings uses a dedicated read-only /archived-leads collection endpoint over archived=true and current scope, with existing signed pagination. New archives retain archivedAt; old missing timestamps stay unknown. No new Firestore composite query shape is introduced beyond the existing archived/assignee/id index. Admin lead-data reset is described in docs/LEAD-DATA-MANAGEMENT.md; it preserves configuration and users.

## Saved write-response retention

The API calculates a seven-day replay deadline from the original receipt time. Existing receipts follow the same deadline. At expiry the API rejects the retry even if the saved response still awaits cleanup. The hourly reminders pass redacts expired responses and backfills recent legacy receipts in bounded batches. It retains the hashed document key and fingerprint as a compact duplicate guard. It does not expire the whole document with Firestore TTL because losing the key would allow a late retry to run the write again. Lead-data reset keeps its own conflict marker.

## Counter retention and runtime configuration

Rate-limit expiresAt is a Date serialized by the Admin SDK as a Firestore Timestamp. The rateLimits TTL policy retains counters for one day; deletion is asynchronous and is not the admission-control clock. The reminders worker converts at most 100 legacy counter strings per transaction, preserves counts and checkpoints progress in maintenance/rateLimitExpiry. It never changes import details or customer data. Deployment waits for the TTL policy ACTIVE and composite indexes READY. Emulator tests prove timestamp storage and conversion, not managed TTL deletion timing.

Dashboard AI budget and push-test cooldown writes also set an expiresAt Timestamp 24 hours after the rate-counter write. The deploy waits for both collection-group policies to be ACTIVE. Admission checks still use the minute bucket or the last send time. Firestore handles expiry asynchronously with no scheduled scan or additional foreground reads or writes. The reminders worker backfills at most 50 legacy counters per UTC hour, including inactive workspace members. It derives expiry from each valid original minute key or push-test timestamp, preserves counts and checkpoints under maintenance/operationalCounterExpiry. Unparseable legacy records remain available for operator review. Import records remain under Admin-managed retention.

Once an hour, the reminders worker removes terminal delivery jobs and their device receipts using the existing status and nextAttemptAt index. It uses a 90-day cutoff for the last recorded attempt or finish. Older cancelled records without a finish timestamp use their last recorded nextAttemptAt. A transaction drains at most ten jobs and twenty receipts per job, retaining the job if more receipts remain. Pending work and its deduplication receipts stay eligible for retries. Tasks, the notification inbox and import history follow their existing retention policies.

CURSOR_SECRET is required by the production API initialization hook and never logged. Both adapters share functions/src/model-config.js and resolve the Firebase GEMINI_MODEL parameter lazily; changing a model override requires deploying affected api/analyzeNotes/leadIntelligence functions. No workflow fallback overrides the parameter.

GET tasks reuses each queried task record and performs one positional batch read of distinct linked leads, then applies current access policy. Missing/deleted/unreadable leads are excluded; standalone tasks remain creator-private. This reduces RPC overhead; Firestore still bills individual document reads and pages are not a multi-request snapshot.

## Indexed Exact match

Every raw Exact condition for source, stage and configured custom select fields is pushed into Firestore. Default single-field equality indexes merge with document-ID order, including nested customFields keys. The store exposes the actual document key through non-enumerable transient metadata for stable signed cursors; it is never persisted or serialized. Contradictory exact values produce an empty page. Existing Equals retains normalization and its bounded scan. No derived lead fields or backfill are introduced.

## Workbook schema discovery and chart categories

Frontend import-fields.ts accounts for populated columns and resolves reviewed names against fresh configuration. Unknown fields default to optional text; schema writes reuse the Admin-only optimistic field-options boundary. Replays/retries reuse normalized labels and stable cf_ IDs; duplicate target mappings are rejected. Schema setup deliberately precedes import preview and is not rolled back on cancellation. Current field/chunk/source size limits remain.

Dashboard-grouping.js is a shared pure category projection used by live and guest dashboards. It filters hidden/deleted/inappropriate fields, follows configured category order, normalizes consistently with Equals and distinguishes missing buckets by stable keys. Text fields are eligible; 20 categories plus an aggregate cap long legends while preserving scanned totals. Personal dashboardField is merged through /me, with dashboard.visualization key-only committed audit events. No field values enter telemetry. AI grounding/fingerprints and deterministic KPI semantics do not change when selecting a chart category.

Import-status.js validates explicit per-import status destinations against current available category fields. New clients send legacyStatus by default; absent fields retain the legacy API path. It transforms before custom-value validation, preserves original sourceStatus outside the lead document, prevents mapped-column overwrites and tracks only explicitly affected fields. Planning retains source metadata and existing scope projections redact restricted rows. Field-version guards and target rechecks protect commit/recovery.

Dashboard presentation uses the effective configured grouping label throughout headings, descriptions and notes. Import status destinations reuse the available-category policy without hiding mapped fields; local conflict resolution focuses existing mapping/field-name controls and preserves source-column review. Server transformation, concurrency, scopes and overwrite checks are unchanged.

## Lead research data flow

Lead/activities writes atomically advance a source epoch and enqueue researchIndexJobs independently of telemetry. The existing leadIntelligence worker advances private hygieneScans/findings/evidence, assistantConversations/requests/contributions and bounded researchChunks backfill/update jobs, with a separate research time budget and failure boundary. Gemini embeddings (768 dimensions) feed ACL-prefiltered Firestore cosine queries; authoritative sources are rechecked before bounded prompts/citations. Counts use full deterministic authorized scans, never vector top-k. The app conservatively marks artifacts stale after source edits. Reset deletes derived collections and suppresses re-queueing. External direct database writes require explicit index rebuilding; all app writes use the shared wrapper.

Research analytics and contact-index diagnostics use adapter field projections to keep read payloads bounded and avoid loading unrelated notes. Projected snapshots are excluded from known-before lifecycle comparisons. Task changes have a separate freshness epoch. Lead-linked work follows current lead access in shared task and Assistant reads; unlinked personal reminders are never retrieved. Business-source changes have a separate monotonic epoch for Assistant invalidation.

## API transport boundary

See [API-INGRESS.md](API-INGRESS.md) for the separately deployed Cloud Run gateway, fixed upstream, bounded decoding, runtime/build IAM, privacy exclusion and Hosting cutover. Domain storage, Auth and policy remain in the existing API Function.

Admin Team reporting is a bounded read module in functions/src/team.js, with TeamPage.tsx and a shared grouped navigation registry. See [TEAM.md](TEAM.md) for current-assignment versus authored-history semantics, scan bounds and index requirements.

## Local MCP integration

[theharithsa/salesdrone-mcp](https://github.com/theharithsa/salesdrone-mcp) is the independently maintained public stdio npm adapter over the same `/api/v1` API, with no direct Firestore access. Fixed GET-only tools retain token scopes, current membership/lead policy, sparse cursors and bounded results. Team/people read scopes are opt-in Admin reads; Google administration remains separate. See [MCP architecture, tests and publication](MCP.md).

### Browser read reuse

Repeat workspace navigation can reuse eligible first-page reads and aggregates in per-tab memory. Identity/policy changes, access errors, writes, focus and manual refresh invalidate the cache. HTTP and Service Worker API caching remain disabled. See [FinOps](FINOPS.md) for lifetimes, visibility limits, scheduled work and the separate Firebase ingress migration plan.

## Company directory and spreadsheet updates

Company names are derived from active lead documents using the existing normalized company field and scope indexes. The directory projects two fields per document and pages past the last company key. Forms continue to write leads through the ordinary transaction. A lead report exports its stable ID and version. Reviewed import planning reads an accessible ID, checks the exported version and compares nonempty editable fields. Commit rechecks current membership, lead and baseline versions and changed contact ownership in the transaction. See [Imports](IMPORTS.md).

## Transactional email

Live lead, task and access mutations enqueue email in the same Firestore
transaction as the source operation. A due-time index built from sortable job
keys and a bounded worker process claims without periodic scans of leads or
membership. The worker rechecks membership, scopes and workspace policy before
sending. Raw Resend callbacks verify the signature and update monotone provider
states. Delivery jobs pin the rendered template revision at the first outbound
attempt to preserve Resend idempotency across deployments. Scheduled digests use projected task and lead fields and a finite
Gemini choice constrained to server-generated insights. See
[Email](EMAIL.md) for indexes, schedules, retention and environment gates. Release announcements are gated by the public Pages release marker, current build identity and Admin setting. A transaction commits each batch alongside its member cursor.

The lead header uses the saved `headerFields` sequence. Quick stage changes go through the existing versioned lead update. An Admin field-type edit updates the configuration document without scanning or rewriting leads. Unchanged custom values stay intact and replacements validate against the active field definition.

### Product choice renames

A versioned Admin edit updates the shared choice dictionary and records
completion in one transaction. The original keys on active and archived leads
resolve to the new label. Other selections, stored lead values and lead versions
stay unchanged. The worker only processes pending jobs from the older batch
migration. See [choice rename completion](BUSINESS-EVENTS.md#choice-rename-completion).

### Default notification email

Workspace delivery uses the existing worker. It enrolls up to six members per
batch in missing future digest schedules and preserves saved opt-outs. The
enrollment cursor and digest writes share a transaction. Completed enrollment
adds zero steady-state reads. Release email uses the current member preference
at staging and again before sending, even if the job was already queued.

### Lead correspondence

Email Beta stores thread summaries, plain-text and sanitized HTML message bodies, due work and content-free
deduplication keys under workspace server-only Firestore collections. Every
thread read checks current lead access. Lead resets remove linked message bodies.
Signed provider receipts are isolated by environment and scheduled work is
bounded. The production pilot uses a dedicated sender and signed callback on the
production environment. The workspace policy is enabled for Admins with an empty
member allowlist. See [Email Beta](EMAIL.md#lead-correspondence-email-beta) for the
configuration and operational checks.

## Initial lead assignment

Admin lead creation can include a teammate. The transaction rechecks the
caller's assignment capability and the recipient's active lead access before
saving the lead and its existing notification. The creator remains the audit
actor. The assignment email follows existing workspace settings and recipient
preferences. It records no stage change. The form reuses the existing assignee
directory. A delegated create adds up to one member read and, when email is
available, one policy read and two existing queue writes. There is no new poller
or delivery schedule.

Shared lead avatar storage and rollout use a pinned public catalog with a
nullable lead field. Private photo references travel on authorized summaries without per-row lookups. The browser downloads private bytes when the portrait enters view,
and the refreshed workspace revision carries the change across clients. See
[Shared lead avatars](LEAD-AVATARS.md).

### Calendar subscriptions

Both builds include Subscribe. A status read runs only when a member opens
the dialog. The server selects the fixed ingress origin from the runtime
environment and reads operational/calendarFeed from that environment’s
database. Production is paused. A missing document or any value other than
boolean true for privacyVerified blocks creation, rotation and feed access.
Signed-out requests to snapshot and subscription management return 401.
One-time downloads remain independent. Follow the [client verification checklist](CALENDAR-ACCEPTANCE.md)
and record observations in [#274](https://github.com/theharithsa/SalesDrone/issues/274).
The link owner is read once in the management transaction. A replay
can recover status but cannot recover the URL.

Google session management creates a 256-bit random credential. Only a second
hash, member reference and version persist. Rotation atomically replaces the
lookup. A provider goes directly to the dedicated ingress. Its proof is
resolved in the same transaction that reads current membership, tasks and lead
access. The response ETag binds the rendered content and current link. No feed
is served from a shared cache. See the [activation procedure](observability.md#calendar-link-verification).

## Workspace tables and lead data

Edit lead reuses the existing admin assignee directory and sends a single versioned PATCH. The transaction checks role, scopes, active membership, target eligibility and contact ownership before committing any field. Only a changed owner advances the assignment revision and queues a new assignment notification when applicable. A simultaneous contact block and owner change share one bounded pending outreach query (101 rows including the overflow check). Unchanged owners require no assignment lookup. The existing committed assignment and suppression events follow the lead diff. Archive runs independently after confirmation.

The store translates choice labels at the read and write boundary. Existing indexed selections retain their original keys. New choices get stable keys in settings/fields.choiceRefs. Query filters use the same dictionary. Rename changes a settings document and its revision. No lead copy job is needed. During rollback, keep a reader that understands keys before accepting further writes.
