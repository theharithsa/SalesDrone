# SalesDrone observability

This document is the implementation contract and release evidence ledger. Entries
are marked by actual evidence; configuration alone is not end-to-end verification.

Lead feature settings reuse the versioned settings audit and committed outbox.
Only the static keys `memberExportsEnabled` and `memberIntelligenceEnabled` are
recorded for those workspace switches. A per-member export edit records the
static `leadExportAccess` key in the existing people audit and committed outbox.
Existing HTTP metrics, spans and logs track permission denials with
finite error codes. Permission checks reuse the workspace policy read, and a
restricted dashboard skips score-document reads.

Expired write-response replays use the finite `IDEMPOTENCY_EXPIRED` error code.
The scheduled cleanup emits only scanned and redacted counts. Request keys,
fingerprints and saved payloads are excluded from telemetry.

## Signal map

Company summaries reuse the normalized companies route and datastore query and count spans. Keep names, lead IDs, member IDs, search text and cursors out of telemetry. A directory read emits no business event.

| Journey | Trace boundary | Canonical evidence | Sensitive data excluded |
|---|---|---|---|
| Login/API | Browser request → authenticated Express span → policy/store spans | Verified membership, not a browser success claim | Google token, email, profile name |
| Lead/call/note/journey | API → Firestore transaction | Per-domain committed transaction outbox event | Contact values, note text, factor evidence |
| Task/reminder | API/worker → persisted task/inbox/push outcome | Committed task/notification counts; worker result logs | Task title, FCM token, phone |
| Import | Validated chunk → Firestore transaction | Unique committed domain-write counts per transaction | Workbook rows, cells, errors with source text |
| AI | Request/worker → Gemini dependency span → validated persisted result | Score/task state commits; no prompt/response capture | Notes, prompts, free text, evidence quotations |
| Token lifecycle | Google/App Check → Admin owner → token transaction | Hashed credential; safe metadata; audit with opaque token ID | Token secret/hash, name, response body |
| Admin | Verified capability → member/settings transaction | Committed versioned domain changes | Invite address, custom-field values |
| Release | GitHub main → verified Firebase deployment | Version/commit/run/build/deployment event | Credentials, source data, customer screenshots |

Calendar snapshot logs use the static `GET /calendar/snapshot` operation
and an allowlisted `calendar.event_count`. No event content, task ID, calendar
file or lead data is exported. Calendar downloads do not emit business events.
Profile activity uses the existing call and task commit signals. Its summary
adds a bounded datastore category. Individual day counts and streak totals
are private and never exported.

## Google Analytics workspace usage

The Firebase-linked GA4 web stream is `G-7LZPTNS713`. Live members can opt in
under **Settings → About SalesDrone → Allow usage analytics**. The preference is
off by default, stored locally per browser and site origin, and reflected across
open tabs. Signed-out, demo, development and emulator sessions do not load the tag.

Hosting permits the Google tag only in the same-origin usage analytics document.
Its URL and page-view parameters are built from a fixed workspace-page list.
Lead detail views roll up to Leads. The document receives no referrer, search text,
route identifiers, business records or user identity. The tag denies advertising
consent and uses a browser analytics cookie with a 90-day expiry. Opting out
removes the frame and stops new measurement. This browser-only path adds no
Firestore operations, workspace API calls or scheduled jobs.

For verification, check the live Hosting frame headers and use an opted-in
browser with no customer interactions. Inspect a GA4 page_view request for the
expected stream, fixed page URL and successful response, then verify the event
in GA4 Realtime with a property-authorized account. Delivery and report visibility
are separate. Dynatrace remains the source for application health, traces and
committed business activity.

## Identity and transport

Tenant ingestion: https://indiacs.live.dynatrace.com (not an apps UI host).
RUM uses the user-provided CDN tag. Backend service namespace is avinyatech;
service names distinguish API, reminder, note-analysis, scoring and telemetry workers.
Resources include service.version, deployment.environment.name and build commit.
The secret is DYNATRACE_API_TOKEN. Classic dt0c01 tokens use Api-Token auth;
OTLP uses HTTP binary protobuf at /api/v2/otlp/v1/{traces,logs,metrics}. BizEvents use
/api/v2/bizevents/ingest; deployment markers use /api/v2/events/ingest.

Backend spans use real OpenTelemetry context and validated W3C traceparent input.
Verified user IDs are hashed before export. A request ID identifies an attempt;
a transaction ID survives Firestore retries; event.id survives export retries.
Incoming context provides correlation only, never authorization. Export requests
are not auto-instrumented, preventing recursion. Firestore spans describe the SDK
boundary, not Google's managed database internals. Scheduled jobs start genuine
worker traces; the original request context is continued/linked only when persisted.

Browser RUM tags approved live workspace members with their verified Google email, as explicitly approved by the application owner. Demo/unapproved users remain anonymous. Account switches and sign-out end the previous session. Backend actor IDs remain hashed; lead contact details, notes and form values are never deliberately added. RUM normalizes operation/route names, masks private content and disables Session Replay. The late script-ready event retries identity application after bounded polling expires. A DOM diagnostic exposes only the identity mode, never the email value. Tenant consent, IP-masking, retention and
server-side RUM settings remain tenant-controlled. Local/emulator sessions do not
load RUM. Browser observations never certify a database commit. RUM-to-backend
navigation requires compatible tenant linking/configuration and is verified separately.

## Committed events and delivery

The observable store records bounded, allowlisted collection summaries in the same
transaction as domain writes. Multiple writes of the same document are counted once
per transaction. Events describe committed writes, not customer business revenue or
unique lead-count deltas. Failed/retried transactions and idempotent replays do not
produce extra committed events. No request body, result object or free-text source
is serialized. Background writes use system attribution unless a trusted caller is
available. Outbox/lease/rate-limit/audit-internal writes do not recursively emit events.

The scheduled exporter leases bounded records, sends individual CloudEvents and
marks delivered only on full documented acceptance. Timeouts/429/5xx retry with
bounded exponential backoff; persistent 400/401/403 stop automatic attempts until an
operator repairs configuration. Expired leases recover. A lost response can duplicate
an accepted event: consumers must deduplicate event.id before summing record counts.
Retain pending/rejected records; never delete them as a retry shortcut. For recovery,
fix the secret/scope/endpoint then reset a selected rejected record to Pending with
nextAttemptAt=now through an authorized operator, preserving its event ID/payload.

## Operational signals and privacy

Request counts/outcomes, request duration (seconds), domain transaction results and
worker/export results use bounded operation/method/status dimensions. Entity IDs,
UIDs, URLs and exception strings are not metric dimensions. Logs contain bounded
semantic event names, result categories, release IDs and genuine trace context.
Export queues/timeouts/flush waits are bounded. Monitoring errors do not replace a
business response or undo a committed operation. The outbox itself adds a bounded
number of transaction writes; preserve Firestore write-limit headroom for imports.

No customer records, lead text, task titles, notes, AI content, tokens or raw URLs
are exported deliberately. Deleting source app data does not erase tenant telemetry.
Retention/erasure must be managed separately. This integration does not create tenant
SLOs, dashboards or alert policies merely by emitting telemetry.

## Verification ledger

| Stage | Required evidence | Release result |
|---|---|---|
| Local OTLP | Independent protobuf receiver decodes all signals and resources | Passed: independently decoded real OTLP protobuf in the automated suite |
| Policy/resilience | Concurrency isolation, retry/idempotency, invalid context, exporter failure | Passed: concurrency, idempotency, rollback, leases, retries and failed-export tests |
| RUM | Approved tag load, masked UI, identity/sign-out, beacon delivery | Build includes approved masked loader; production beacon and native linkage require browser/tenant verification |
| Deployment | Secret bindings, function versions, worker health | See the versioned GitHub Actions deployment artifact and function revisions |
| Ingest | Distinct accepted response for traces, logs, metrics, BizEvents and release marker | Live synthetic probes: OTLP traces/logs/metrics HTTP 200, zero rejected; BizEvents 202; event marker 201 with OK result. Workflow verifies each deployment separately. |
| Search | Authorized tenant query locates exact IDs/versions | Requires query access; ingest alone is insufficient |
| Cross-signal | Navigate actual RUM action to backend trace | Requires tenant configuration and direct verification |

Release-specific deployment evidence is retained in GitHub Actions artifacts. Do not silently promote
HTTP acceptance to tenant searchability or assert cross-signal linkage from a custom
trace-id field alone.

## Email tagging verification

The RUM identifyUser call accepts the approved member email. Local lifecycle tests cover late readiness, stale login cancellation, account switches and sign-out. Tenant query credentials were checked during this release and returned HTTP 401; searchable email-tagged sessions remain unverified. Do not treat a successful browser API call as proof of tenant-side visibility. New sessions must use the updated app; historical hashed sessions are not relabelled.

## Per-release instrumentation probes

The deployment workflow forwards synthetic SDK-generated OTLP traces, metrics and logs under salesdrone-deployment-check, without reading customer data. It decodes partial-success responses and requires zero rejected records for every signal. Separate deployment BizEvent and CUSTOM_DEPLOYMENT marker receipts must be accepted. monitoring.json records only signal status/rejection counts and safe release IDs. This verifies ingest acceptance, not tenant searchability, live user behavior, worker health or native RUM-to-trace navigation.

Lead blade resizing is local presentation only. Do not export pointer coordinates, lead names, per-drag logs or fabricated business events; stage/assignment mutations retain the existing server-confirmed instrumentation. Release verification still checks OTLP and deployment-event acceptance.

Lead workspace navigation reuses safe RUM navigation and existing API instrumentation. Overlay resize, tab switches and sidebar collapse do not create canonical domain events or send comment contents. Release probes continue to verify logs, traces, metrics, deployment BizEvent and marker receipts separately from tenant searchability.

The explicit same-version v1.6.1 maintenance deployment is identified by commit SHA and workflow run, preserving the original release tag. Composer typing sends no inference request or telemetry content; the existing sanitized activity API instrumentation and committed event outbox remain authoritative.

Lead All/Comments/Calls tabs reuse existing safe navigation and API telemetry. Local filtering creates no canonical business event or new trace/log/metric payload. Review details, call comments and unsaved drafts remain excluded. Same-version maintenance deployment signals retain exact commit/run identifiers.

## v1.6.2 BizEvents normalization

See [the business event catalog, diagnostics and DQL templates](BUSINESS-EVENTS.md). The committed outbox and GitHub deployment notifier now send application/cloudevent+json with consistent provider fields. The original ordinary-JSON receipts were accepted but their intended field normalization was not tenant-verified. Preserve historical IDs; do not replay delivered records. A bounded salesdrone.bizevents.delivery counter records finalized delivery attempts by outcome/status class; lease-loss attempts cannot report success. Source/delivery trace limits and privacy exclusions remain unchanged.

Book mode (v1.6.3) is a self-owned cosmetic preference. Reuse existing safe PATCH /me request spans/logs/metrics and release BizEvents. Do not emit a lead/business conversion or capture text, palette values or per-keystroke events for a style change; preference records remain excluded from the business-domain outbox.

The v1.6.4 lifecycle-button and task-tab layout correction reuses existing suppression/archive request telemetry and committed events. Do not create conversion events for cosmetic button changes, expose customer text or change private task scopes.

## Durable per-setting audit (v1.6.5)

[Settings audit coverage](SETTINGS-AUDIT.md) now includes personal preferences, closing their previous export gap. Atomic auditEvents.settingsChanges and settings.audit.committed outbox records are produced even when OTel is unavailable. Only committed net changes emit events, with hashed identities/control keys and no values. Large definitions use 40-key chunks. Accepted export emits settings.audit.delivered logs using the existing genuine trace, delivery counter and retry diagnostics. No new metric dimensions, request body logging, audit-read API or token permissions. Demo and OS-only changes remain excluded. The earlier statement that preference records produce no events is superseded for this explicit audit stream; generic preference document summaries remain excluded.

Illustrated avatar preferences and crop previews stay local. Existing attachment and HTTP signals cover saves. Do not include names, initials, object URLs or photo references in telemetry.

Personal font changes reuse the appearance section of the transactional settings audit. The only new exported change key is fontStyle; no preference value, sample text or activity content is added to telemetry. Existing OTel request traces/metrics/logs and canonical audit delivery remain authoritative. Invalid, denied, unchanged and rolled-back updates emit no committed font change. Tests: functions/test/font-style.test.js and the Auth/Firestore emulator integration.

## Desktop display scale audit

Display-scale saves reuse the personal appearance audit and atomic settings.audit.committed outbox. The new exported key is displayScale; values, names, screen text and customer records are excluded. No-op, invalid and denied writes emit no committed change. Existing request traces, metrics and safe logs cover the API without new cosmetic events. The release workflow reports version 1.8.0, commit and deployment outcomes through the existing deployment signals; HTTP acceptance still does not prove tenant-searchable data. Tests: functions/test/display-scale.test.js, settings-audit.test.js and emulator.integration.js.

## Batch leads and private files

Atomic batch updates reuse committed lead, journey, activity and assignment notification signals. Attachment metadata commits use the leadAttachments domain in the existing safe outbox, with count-only dimensions. Storage upload/download/delete have explicit dependency spans; no object paths, names, checksums or bytes are attributes. Frontend RUM operation templates now distinguish fixed batch paths and attachment/content routes, including PUT. Cleanup logs export removed/failed counts and failures never break reminder dispatch. Storage Rules and bucket public-access prevention keep direct access closed. Deployment events include v1.9.0/SHA and Storage deployment is part of the main pipeline. Unit privacy tests inspect events; HTTP receipts remain separate from tenant searchability.

## Local v2 visual redesign

The Material 3 preview retains current RUM page identities, API route templates,
member-email identity policy and canonical backend outboxes. No colour, layout or
tab selection invents a backend business event. The separate fictional admin review
entry has no RUM tag or API transport. No deployment event is sent for local work.
After design approval the existing workflow must report the real version/SHA and
verify delivery independently of tenant searchability.

### Local mobile patch 2.0.1

Mobile filter drafts do not create business events or server writes. Apply changes
only the existing lead query. Saved display zoom reuses PATCH /me and its committed
preference-key audit/outbox; no new telemetry field, email policy or event type is
introduced. Client page identities and authenticated API traces/logs/metrics are
unchanged. Deployment events are reserved for a later authorized publication.

The local task-list refinement reuses existing task API metrics, traces, sanitized
logs and server-committed task events. Header/status/menu presentation introduces
no API, permission or new event. Demo completion/cancellation is in-memory only;
no deployment signal or live task-delivery claim is made during local review.

The local theme-button redesign changes only the shared control's presentation.
Existing personal appearance saves retain their current API/audit/outbox path;
login/demo changes remain local. No new metric, trace attribute, log payload or
business event is introduced.

Leading mobile lead checkboxes and workspace logo removal are presentation-only.
They keep existing batch selection/open navigation, API permissions and safe RUM
behavior; they introduce no server write, business event or telemetry payload.

## v2.0.1 instrumentation and CI completion

See [the completed gap analysis](OBSERVABILITY-PLAN.md) and the repository
[Observability agent](../skills/salesdrone-observability/SKILL.md). Follow
[its operations runbook](../skills/salesdrone-observability/references/operations.md)
for PR-first release, bounded MCP validation and recovery. Current Classic token
transport is supported by the official [OTLP API](https://docs.dynatrace.com/docs/ingest-from/opentelemetry-classic/otlp-api)
and [authentication reference](https://docs.dynatrace.com/docs/dynatrace-api/basics/dynatrace-api-authentication).

New contracts (in addition to the existing request/worker/delivery signals):

| Instrument | Type / unit | Bounded dimensions / meaning |
| --- | --- | --- |
| salesdrone.runtime.memory | Gauge / By | kind=rss,heapUsed,heapTotal,external; process memory |
| salesdrone.runtime.cpu | Delta observable counter / s | mode=user,system; process CPU, not VM utilization |
| salesdrone.runtime.event_loop_utilization | Gauge / 1 | utilization since previous collection in this process |
| salesdrone.telemetry.exports | Delta observable counter / batch | signal=traces,logs,metrics; outcome=success,failure; SDK callback result |
| salesdrone.telemetry.flushes | Counter / flush | outcome=success,failure,timeout; recorded after bounded flush for subsequent export |
| otel.sdk.processor.span.* / log.* | SDK self-observability | queue capacity/size, processed and queue_full drops; bounded SDK component/type/error labels |
| salesdrone.outbox.records | Gauge / record | state=Pending,Sending,Rejected; exact aggregate sampled before drain |
| salesdrone.outbox.oldest_due_age | Gauge / s | age of earliest due Pending/expired Sending work observed at drain start |
| salesdrone.ci.results | Counter / result | check, outcome, kind=case/check; no IDs as metric labels |
| salesdrone.ci.duration | Histogram / s | same dimensions; measured source duration, not report processing time |

Each warm process has a random service.instance.id resource to prevent merging
independent delta streams. Cardinality is bounded by deployed runtime instances,
not users or requests. Process/runtime metrics are not infrastructure monitoring.
The explicit MeterProvider is shared with SDK batch processors for supported queue
self-observability; it is not a second SDK. Shutdown flushes/stops both providers.

Exporter callbacks are observed once, normalized to safe error categories, and
produce a sanitized platform diagnostic on failure. Customer data/error messages
and exporter URLs/credentials are never diagnostic attributes. A callback success
is not independent partial-acceptance validation; deployment probes decode the
actual OTLP response, and tenant queries check visibility. Exporter diagnostic
counters can be delivered only after the exporter recovers. No durable OTLP queue
is promised; business outcomes retain their separate durable outbox.

Existing domain CloudEvents now include optional numeric known-transition fields:
records.completed/cancelled/reopened/soft_deleted on tasks, and
records.archived/suppressed/unsuppressed/stage_changed/assignment_changed on leads.
These require a read-before-write snapshot and count final document transitions
once within the domain transaction. Failed transactions cannot emit them. They do
not export old/new values, add historic facts or create additional event totals.

Trusted main CI emits `com.avinyatech.salesdrone.github-actions.ci.workflow.completed`,
`.ci.check.completed`, and `.ci.testcase.completed` CloudEvents. `ci.kind`, `ci.check`,
`ci.status`, `ci.duration.ms`, and hashed `ci.case.id` describe actual execution.
Source test names/errors/output and fixture contents are excluded. A skipped/todo
case stays skipped; checks after a failure remain not-run. Case events and step
summaries are different aggregation levels; do not add them together.
CI spans/logs describe processing the retained execution report, not fabricated
historic test spans. Actual source completion time/duration are event metadata.
All carry automation-confirmed authority, stable event/transaction IDs, release,
commit and GitHub run metadata; native app commits retain server-confirmed authority.

PR verification receives no ingestion or deploy secret. A separate always-run main
observe job downloads safe artifacts after verify/deploy/documentation settle and
reports all their outcomes. HTTP 202 is required per CI event. On network loss,
retry the same event ID; on 400/401/403 stop and diagnose. Artifacts preserve safe
results/receipts for 30 days. Reporting failure never rolls back an app deployment.
A reporting-only retry preserves source verification attempt IDs. Test catalogs,
manual cases and browser/physical tests are never silently labelled executed.

RUM storage denial now retains a distinct random per-page fallback instead of a
shared browser:session tag. Request actions close exactly once even when property
recording throws. Existing approved live-email policy, account switch/sign-out,
manual route names, first-party propagation and Replay exclusion remain unchanged.
No browser OTel gateway, new credential, scope, API or tenant setting is introduced.

The connected MCP was verified as bos01241 / indiacs.apps.dynatrace.com and found
existing SalesDrone 2.0.0 logs. Release-specific 2.0.1 transport, tenant search and
native RUM linkage evidence are recorded after deployment; this section alone is
implementation guidance, not a verification certificate.

## Archive browser (2.1)

GET /archived-leads is a read-only scoped list: existing normalized HTTP RED metrics, request traces and allowlisted logs cover it, without customer field attributes or a canonical read event. Archiving reuses the existing transactional leads.committed records.archived and tasks.committed cancellation counts; adding archivedAt does not introduce a second event. Release-time tenant and production evidence is recorded separately from this contract.

### Global lead reset

leadDataResets.committed uses the backend provider and server-confirmed authority. Job state commits include numeric reset_started/reset_completed/reset_blocked transition counts. Existing per-domain records.deleted summaries cover acknowledged deletion batches without names, titles or file paths. Worker/HTTP RED metrics/logs/traces remain bounded; no new labels or tenant settings. Audit and telemetry outbox records are retained. Observe completion separately from POST acceptance; never execute a production reset simply to generate tenant evidence.


## Field visibility and Settings layout (2.2)

Expanded hiddenFields choices reuse the existing Admin PATCH /field-options RED
metrics, request traces, sanitized logs and atomic settings.audit.committed outbox.
The change key remains hiddenFields; no labels, contact values or new dimensions
are exported. No-op/denied/stale/rolled-back saves produce no committed change.
Text spacing and icon rendering produce no domain event. Production deployment
and tenant verification remain separate from configuration-preview interactions.

## Collaborative imports (2.3)

Committed import writes reuse domain outboxes and HTTP traces/logs. Safe lifecycle counts include import_created, import_updated, import_unchanged, import_skipped, import_preparing, import_completed, import_blocked and import_details_deleted. Never export source baselines, filenames, candidate identities or comments. RUM redacts IDs/query values. Local lifecycle tests/emulator persistence are separate from production/tenant searches, pending authorized publication.

## API and deployment hardening (2.3.1)

Deployment event success now requires all seven infrastructure/application/live-check phases. Payload schema, providers and classic marker transport remain unchanged; #71 (SDLC platform events and tenant bucket verification) is a separate change. BAD_JSON and PAYLOAD_TOO_LARGE are bounded response codes; no raw parser messages, source cells or duplicate lead IDs enter response details. Existing HTTP and committed attachment telemetry cover the fixes.

## Engineering maintenance signals

Task page batch reads produce a value-free firestore.getAll dependency span. Transactional batch reads populate the same known-before snapshot map used by committed outbox counts. Archive activity creation reuses committed activities/leads counters and emits no customer text in telemetry. Rate-limit conversion logs contain only scanned/converted/complete counts, never keys or counter values.

CI adds fixed lint/components labels and actual Vitest leaf-case results with hashed IDs and bounded duration/status. Synthetic assertions and DOM/error output stay out of exported events. A passing jsdom test does not imply browser geometry, device certification or tenant-query visibility. SDLC deployment transport migration remains tracked separately in #71.

## Exact match query signals

Exact match is read-only and reuses existing HTTP RED metrics, request/query spans and privacy-safe errors. Do not emit a fabricated customer business event or include filter values in telemetry. No lead-data backfill or new maintenance signal is introduced; bounded internal rate-counter TTL conversion retains its own numeric progress logging.

## Import setup and dashboard display preferences

Admin import field setup reuses manage-fields audit metadata and atomic settings.audit.committed events from PATCH /field-options. Creation is an explicit reviewed schema operation before import preview; import commit/replay events retain existing authority and privacy. No workbook cells/headers/custom values are exported.

Personal dashboardField changes use dashboard.visualization in settings audit, changed key dashboardField only, with no selected field ID/value. Default normalization avoids false first-save changes and older clients preserve omission. Read-only dashboard category counts reuse existing HTTP RED/query spans and create no business-commit event. Popup/typography changes add no API/telemetry event.

Explicit import status destinations and sourceStatus stay in authorized import details, never telemetry. Destination validation reuses request/error spans; no field label or source status is added to metric dimensions or events.

Field-aware dashboard copy and import mapping-conflict focus are presentation only. They add no business event, metric dimension or request payload field. Existing approved field setup/import writes retain their audit/outbox paths. Never emit configured field labels, workbook headers or status values as telemetry attributes.

Cleanup-lock feedback reuses the existing `LEAD_DATA_RESET` code, sanitized HTTP 503 logs/request spans/RED metrics and reset lifecycle events. The fixed client message and Retry-After header introduce no event, dimension or customer payload. Failed preview writes create no import committed event; unrelated provider errors remain redacted.

Score-factor spacing/unknown-value presentation reuses existing safe reads and refresh signals; no canonical event, value, quote or metric dimension is added. The authorized v2.5.2 maintenance is identified by commit/run while preserving its original tag.

Stage/detail saves retain existing authorized HTTP/Firestore spans, logs/RED metrics and committed lead/journey/activity outbox events. Retained shared contact keys do not add new telemetry. Personal stage grouping uses existing key-only preference audit. Dialog control sizing is presentation only; no contact values, labels, screenshots or new dimensions/events are exported.

## Lead research signals

Research uses existing HTTP RED metrics, safe Firestore/Gemini dependency spans and the shared scheduled worker. Count-only research logs report processed/indexed/failed work; prompts/questions, notes, names, contact values, replies, chunks and vectors are excluded. Committed hygieneScans/assistantConversations/assistantRequests domain events include completed/failed/stale/deleting transitions. ai.research settings audits export changed control keys only. Index maintenance produces no fabricated customer business event. The release checks all five deployed functions and separate signal receipts; tenant searchability requires actual query evidence.

Research adds `salesdrone.research.operations` ({operation}) and `salesdrone.research.duration` (s), with only kind=plan/themes/embedding/batch and outcome=success/failure. Durations measure active calls/batches, not invented spans across asynchronous idle time. Where available, worker steps link the real originating request traceparent; no synthetic trace IDs are generated. New Async jobs do not establish native RUM linkage without separate live verification.

Research outcome outboxes remain atomic when the OTel SDK is unavailable. Missing attempt attribution is explicit (`request.id=unavailable`, system actor, genuine transaction ID, no trace parent); later delivery does not fabricate a historic source trace. Telemetry bodies still exclude all questions/answers/evidence.

## 2.6.1 transport and restore coverage

The separate salesdrone-ingress Cloud Run service uses the shared OTel SDK and
version/SHA plus K_SERVICE/K_REVISION resource identity. Real server/forward spans
propagate W3C context to the existing API. Only fixed route/method/status/error
categories are metrics dimensions. No URL/query, auth header or body is exported.
Cloud Logging excludes automatic ingress request logs; sanitized outcomes remain.
Bounded JSON rejections cannot create domain events. Restores use the existing
atomic lead lifecycle outbox with restored=1, preserving audit and retry semantics.
CI reports actual ingress cases; deployment requires and records the ingress
revision/parser boundary separately from the five Functions. Ingestion receipts,
tenant queries and RUM cross-signal linkage remain separate evidence.

The request-billed ingress finalizes the forwarded span and server completion
signals before a bounded export. Response completion waits for the flush.
Concurrent completions that miss an active batch join the next one. The export
budget is part of the request deadline, and exporter failures preserve the
chosen response. Use a synthetic trace ID plus the Cloud Run revision to query
the real gateway signals independently of deployment probes.

The operational ingress identity path is `/ingress-health`, separated from `/api/*`
in request metrics. A managed HTML/error response cannot satisfy health verification.
The first 2.6.1 rollout stopped at this boundary; 2.6.2 completes cutover using the
same signal contracts. Tenant query access is still independent: the installed
indiacs-apps CLI context currently references a missing OAuth credential.

## Complete test-case receipts

All five actual case suites (functions, ingress, web, components, emulator) archive sanitized NDJSON and independent runner-total summaries. Verification rejects missing/empty/incomplete/duplicate receipts, rather than claiming a successful suite implies emitted events. The emulator runner uses root-relative reporter paths even when npm invokes it from functions/. Trusted reporting projects only case IDs/statuses/durations/times and marks evidence completeness separately. Verify exact run/commit testcase totals by ci.check in Dynatrace. Earlier missing ingress/emulator events remain historical gaps; do not synthesize them.

Shared lead task routes reuse safe HTTP metrics/traces/logs and committed task/delivery outboxes; a collaborating editor never becomes the delivery recipient. Assistant business queries reuse the existing asynchronous job lifecycle and source invalidation epochs. Only static tool/dataset metadata and aggregate outcomes may enter telemetry; prompts, notes, contacts, task titles, filenames and model/source payloads remain excluded. Header telephone links require no new server mutation or business event.

The accessible main Tasks view reuses bounded GET /tasks HTTP metrics/logs/traces. Current responsible/lead names and view/cursor query contents are not telemetry dimensions. Mutations reuse existing versioned task/domain outboxes and the shared lead-edit route; the phone typography fix creates no API mutation or business event.

### Team reporting
Team overview/activity/directory and assignee filtering reuse fixed HTTP route metrics, traces and logs. They do not mutate business state, so no new committed business event is emitted for a read. Never attach member names/IDs, comments, task titles, per-person dashboard contents, raw query values or cursors to telemetry. Normal release/test-case events remain commit-bound. The Team feed returns literal text only to authorized Admins and never sends it to Gemini.

## Local read-only MCP boundary

MCP requests reuse fixed API GET route labels and existing safe HTTP metrics, traces and logs. Standalone MCP observability is owned by [theharithsa/salesdrone-mcp](https://github.com/theharithsa/salesdrone-mcp); it does not export credentials, arguments, results or customer text. Read tools do not commit business changes, so no new canonical business event is needed; authentication rate/last-used metadata can change on reads. Protocol/package cases and npm publishing run in the standalone repository. This repository retains API/policy cases and API deployment signals. See [MCP verification](MCP.md).

## Application journey contract

The current [journey contract](OBSERVABILITY-JOURNEYS.md) supersedes older completion-only logging, classic deployment-marker and RUM outcome guidance. It defines the privacy allowlists, finite errors, DB/dependency and worker metrics, atomic semantic/audit outboxes, SDLC routing, browser property setup and separate runtime acceptance gates. See observability/queries and observability/detections.json for production-only views and reviewable detection definitions.

## Monitoring operator handoff

[The monitoring pack](../observability/README.md) contains generated offline notebook content, production-only rate/bucket queries, versioned detection policies and read-only validation. No tenant documents, detectors, notification routes, histogram settings or IAM are installed by the app. Use `obs:check` to reject drift, `obs:verify` for read-only query evidence and `verify-monitoring-inputs.mjs` for explicitly synthetic OTLP failure/recovery proof. True histogram p95 uses the `_bucket` series; the summary metric supports mean, not request p95. Tenant bucket storage remains owner-controlled.

Lead field and historical-note search, custom Team date ranges and report reads use existing route metrics, traces and logs. The export audit retains aggregate row, column and optional comment counts. Task completion, reopen and reschedule events record the action and approved task facts. Task comments and lead search/export values stay out of telemetry. Field layout saves audit the static control keys. Card ordering is stored in the current browser and has no server event.

Appearance settings record the static `accentPalette` key through the existing
settings audit. Palette colours, chosen font names and book navigation content
are excluded from committed audit metadata. Page turns add no API calls.

The default lead timeline reuses the existing scoped activities and tasks GET routes and their HTTP metrics, traces, and logs. Loading the timeline emits no committed business event. Task titles, comment text and due dates stay out of telemetry.

The Companies directory uses the authenticated HTTP route's existing duration, status and datastore-read telemetry. The browser emits only the Companies page identity. Company names, search text, workbook cells, IDs and phone numbers stay out of telemetry. Reviewed Excel changes retain the import completion and stage-transition records already used by imports.

## Transactional email

Committed email job states emit email.delivery events through the existing
outbox. Each worker attempt links the original trace to the email.deliver and
resend.send spans. The email.operations counter and email.duration histogram
record finite dispatch outcomes and receipt states. They omit provider IDs,
addresses, raw callbacks, message contents and Gemini input and output.
Accepted means Resend accepted the request. Delivered requires a signed provider
receipt. Tenant-search evidence is a separate pre-production acceptance item.

The inline stage control reuses the lead mutation’s transition event and HTTP signals. Header order and field-type edits reuse field-options audit keys and HTTP signals. Phone values stay out of telemetry.

### Workspace revision checks

Use existing authenticated GET /me request metrics, traces and error logs. Count real dashboard and list requests separately from profile checks. The revision is a private equality hint and has no business event. Keep markers, cache keys and response bodies out of telemetry. Verify request frequency and Firestore usage after deployment.

### Email Beta

Measure email worker outcomes and follow the signed webhook operation and
provider send spans. Settings audit emits only changed key names. Correlate Beta
queue, delivery and erasure with operation names. Bodies, recipients, subjects,
reply headers, provider payloads and provider IDs are excluded from telemetry.

## Choice rename completion

Run `node --test functions/test/preprod-product-event.test.js` offline.
The probe calls the versioned Admin field-options API in memory, checks the
resolved selections and unchanged stored keys, and isolates the single committed
rename event. No Firebase records are read or written.

After the pre-production workflow, open the `preproduction-monitoring-<run>-<attempt>`
artifact and check `product-event-verification.json` for the merged commit,
`updatedLeads: 0` and HTTP 202. The monitoring step is non-blocking. Verify
searchability separately in Grail by substituting the receipt values below.
Expect one event with a zero physical write count.

```dql
fetch bizevents, from: now()-2h
| filter event.type == "com.avinyatech.salesdrone.settings.choice_renamed"
| filter event.id == "<eventId>" and build.commit == "<commit>"
| filter deployment.environment.name == "pre-production" and data.synthetic == true
| summarize events = count(), writes = max(leads.updated)
```

### Shared lead avatar changes

A committed `com.avinyatech.salesdrone.leads.avatar_changed` records only the
selection or reset action plus common correlation fields. Replay and unchanged
choices add no avatar change event. The application never adds the chosen ID,
lead ID or Storage link to this event. Public image loads bypass the authenticated
RUM request wrapper. The browser's Dynatrace event modifier masks lead pages and
requests and strips queries and fragments from public avatar resource URLs before
transmission. The actual Storage request keeps its catalog URL.

The SalesDrone OpenPipeline user-event pipeline additionally drops records that
still have a raw lead path or avatar query, including from older web builds.
Dynatrace protects its captured URL fields from pipeline rewriting. The
[matcher](../observability/rum-url-privacy.dql) applies only to the SalesDrone web
frontend. It retains sanitized events and static lead routes. Verify the matcher
with synthetic records and count-only Grail checks. Historical records follow
existing retention rules.

## Calendar link verification

Check the target environment with subscriptions paused before first activation.
The script never writes Firestore. Production activation is blocked by INS-219.

| Target | Read-only inventory | Separately authorized exclusion install | Inert privacy checks after deployment |
| --- | --- | --- | --- |
| Pre-production | `node scripts/calendar-log-privacy.mjs` | add `--apply` | add `--probe` |
| Production | `node scripts/calendar-log-privacy.mjs --production` | add `--apply-production` | add `--probe` |

Stop for inherited or additional sinks, missing exclusions or incomplete results.
Production checks cover the direct ingress, salesdrone.in and both Firebase
Hosting aliases. Production filters automatic ingress request logs. Require
the sanitized ingress completion record for each probe and denial by request
ID, status and duration, plus the upstream snapshot control. Pre-production
also requires the automatic ingress control. Send a GET under
/api/v1/calendar/feed/ with probe- followed by 32 random lowercase hex digits,
.ics and a probe query parameter containing another 32 hex digits. This reserved
shape returns an empty calendar without looking up a token. Change the prefix
to denied- and expect 404. Confirm nearby controls arrive. Search each marker
in Cloud Logging, exported destinations and Dynatrace logs and spans after
ingestion. Verify static feed status and timing. Never search a real link.

Keep privacyVerified absent or false on
workspaces/avinyatech/operational/calendarFeed in the production (default)
database. The preprod database has an independent flag. Only a separately
approved operator change after all acceptance checks may enable the target
workspace. Pause immediately on drift. Verify a private refresh returns 404
even with a prior ETag. Revoke compromised links before resuming since a
pause alone is reversible. Recheck after any routing or instrumentation change.
Match the same bounded time window in Dynatrace logs and spans. Search the
path and query markers for each probe and denial separately from the
snapshot controls for each origin. Require positive ingress and API telemetry, successful
feed spans at both hops, denied spans at ingress, and no feed markers.
Record counts only in [Calendar acceptance](CALENDAR-ACCEPTANCE.md).

## Workspace tables and lead data

Use settings.choice_renamed for shared dropdown changes. The physical update count can be zero. Keep choice labels, workbook rows, file content, names, customer identifiers and phone numbers out of telemetry.
