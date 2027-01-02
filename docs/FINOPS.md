# Firebase operating budget and ingress migration

## Companies and workbook edits

The directory reuses the lead company-name index. Opening it requests 30 projected lead records plus one lookahead, with a 100-row request ceiling before lookahead. Names-only cursors skip the last group. Summary cursors continue by lead ID within the group. Search submits explicitly, and the first unfiltered page uses the member's 15-second in-memory read cache. Directory reads create zero documents and require no backfill. A reviewed workbook row with an exported ID uses one scoped lead lookup to identify its target. Changed contact keys and the comparison baseline are read separately. The emulator exercises the database query and staged update. Billed index reads and live usage depend on traffic.

Summaries add one projection of up to 121 pending tasks per batch of up to 30 visible lead IDs. At 121 matches, the service uses indexed counts per company within that batch, with up to four concurrent reads. At most 30 such aggregations are needed on the default page and 100 at maximum size, plus the usual access and settings checks. The 100-lead page reads up to 101 leads and four task projections. Aggregation charges depend on matching index entries. Separate search and continuation requests bypass the tab cache. No polling or per-row browser calls are added.

## Baseline and attribution

Firestore Standard lists 50,000 document reads and 20,000 writes per day in the free quota, plus a separate delete quota. The project can still accrue Blaze charges, including from eligible index entry reads, TTL deletes, Functions and ingress. Treat the reported 500,000 figure as a starting point. Obtain the project, database, exact interval, read/write/delete breakdown, request volume, callers and billing SKUs before attributing the total. [Firestore billing](https://firebase.google.com/docs/firestore/pricing)

| Path | Cost mechanism | Status |
| --- | --- | --- |
| Leads, Tasks, Today and field configuration | Route changes can repeat first-page and summary reads. The summary already uses five aggregation queries, which still read index entries. | Local candidate caches selected first pages and aggregates. |
| Lead scores | Each bulk refresh performs one lead access lookup and one score lookup per requested lead, plus configuration and policy reads. At 100 loaded leads, the old 30-second interval could trigger about 24,000 point lookups per visible tab-hour. | Local candidate pauses hidden polling and changes the visible interval to 60 seconds. The initial lookup remains. |
| Inbox | Up to 100 rows plus visibility checks on the minute poll. Page navigation and updates previously restarted the poll. | Local candidate keeps one poll across page navigation, limits focus-driven polling to at most once per 30 seconds and honors inbox events immediately when idle. Follow up with a scoped unread indicator that preserves older unread and assignment semantics. |
| MCP/PAT | Every accepted token request transaction updates both token and owner rate counters. A first use in a minute can also update token metadata. | Keep durable rate limits. Measure request volume before proposing changes. Prefer a scoped aggregate over paging a full collection for a count. |
| Background work | Four minute schedules incur idle queries, retries and telemetry/outbox writes. | Measure idle versus busy work separately. Verify due-time and delivery SLAs before changing schedules. |
| Cloud Run ingress | Separate request hop, its own runtime and container artifacts. | Request-based billing and zero minimum instances. Compare billable instance time and request volume before and after rollout. Measure Cloud Build and Artifact Registry separately from Firestore. |

The score example is a modeled operation count, including missing-document lookups. It is neither invoice data nor proof that this path caused the reported spike.

## Android workspace cache

The optional revision reuses the epochs read by the identity transaction and adds one point read of the requesting member's marker. A standard profile request, demo or non-reader adds none. In addition to existing session checks, a visible main screen makes up to 60 checks per hour including the usual Google verification, membership, policy and preference reads. That adds at most 60 marker reads per foreground hour for the timer alone. There is no background timer, collection scan, extra index, subscription or scheduled job.

Each CRM transaction writes at most one small marker per distinct affected assignee or task recipient. A reassignment from A to B normally writes two markers. The existing task and business epoch documents include shared task and configuration versions. Field configuration can add one epoch write. No profile read advances a revision. These are modeled costs. Review actual per-route requests and Firestore usage after deployment.

In the Android emulator ten consecutive unfiltered first-page calls used one HTTP request. Changes, expiry and explicit refresh fetch the latest data. The API v1 release checks cover scope changes, private task isolation, rollback, idempotent retries, emulator writes and the unchanged profile contract for existing clients. Verify two devices on the same account and check the production request rate after rollout.

## Browser cache contract

The in-app tab memory stores up to 24 recent entries. First-page lead/task lists can be reused for 15 seconds, summary/dashboard for 30 seconds, and field options for 45 seconds. Identical in-flight reads share a request. The cache is scoped by the authenticated user, active session epoch, membership and access policy versions and scope. Successful writes, manual refresh, focus, account change and access errors clear cache entries. An old in-flight request cannot refill a cleared cache. External changes can take up to the relevant TTL to appear on repeat navigation. Full reload fetches from the server.

Searches, cursor pages, lead details, activity, inbox, attachments, authorization and tokens use fresh requests. This cache adds no IndexedDB, localStorage, Service Worker or CDN caching for private API data. Existing HTTP no-store, App Check and deny-all Firestore client rules remain. Every server request still performs its current authorization. Reassignment and policy changes invalidate saved data on the usual authority refresh; if immediate display revocation is required for a surface, exclude that surface from the cache.

## Measure and set a budget

1. Compare seven matched baseline days with seven days after an approved rollout. Use Firestore usage/Cloud Monitoring for document counts, billing SKU totals for charges, and sanitized Dynatrace route/worker metrics for traffic. Align day boundaries with Firestore billing, and separate releases/import days and distinct caller types.
2. Reproduce the high-volume paths with synthetic data. Count requests and store operations for login, opening each screen, revisiting before and after TTL, manual refresh, one hour of idle foreground/background tabs, a representative MCP query, and scheduled workers with an empty and full queue. Use Query Explain for suspected expensive Firestore queries with bounded examples.
3. Start with review thresholds of 40,000 reads and 16,000 writes per day (80% of the Standard free quota). Review rolling daily counters and rising spend against the user's agreed limit. Budget alerts notify; they do not stop spending. Assign someone to investigate bursts before tightening production throttles.
4. Prioritize measured high-volume routes: an authorized unread indicator, denormalized score summaries only if measured reads outweigh added writes and invalidation cost, and targeted MCP filters/aggregates. Preserve mutation audit and authorization even when reducing amplification.

Terminal reminder retention shares the existing scheduled invocation. At most one indexed pass per scheduled UTC hour selects up to ten old terminal jobs and reads up to 21 receipts per job. A full pass deletes at most 210 documents. No additional task or notification-path reads are needed. Measure cleanup separately from the one-minute delivery scan, including empty and retried queries.

The one-time legacy operational counter backfill shares the existing hourly pass and caps conversion at 50 documents per invocation. Budget at most 1,200 conversions and their eventual TTL deletes per day, plus the bounded member lookup and checkpoint. Completion leaves one progress read per hour. Preserve the checkpoint during rollback.

Request replay retention adds no foreground datastore operations. The existing hourly worker reads at most 50 indexed due receipts and 50 legacy records per pass, plus its checkpoint and the existing transaction guard. It writes at most 100 changed receipts and one checkpoint. The legacy scan stops after its cursor completes. Compact key records remain stored to prevent duplicate writes. Budget separately for indexed reads and Firestore transaction retries.

## Move off the standalone Cloud Run ingress

Target the existing Firebase Hosting, Cloud Functions, Auth/App Check, Firestore, Storage and FCM runtime. Functions v2 runs on Cloud Run infrastructure, so removing the independently deployed ingress is a reduction in managed services and one HTTP hop. It will not by itself reduce Firestore operations. Keep Dynatrace and GitHub as operational integrations and Gemini as the approved AI provider while separately assessing Firebase AI support and feature equivalence. [Functions version comparison](https://firebase.google.com/docs/functions/version-comparison)

1. Inventory the standalone ingress, its dedicated service account, build/source bucket, artifact repository, GitHub WIF permissions, Hosting rewrites and monitoring. Distinguish these from resources managed by Firebase Functions.
2. Prove a Hosting rewrite directly to the existing Firebase HTTP function on a test project or an isolated preview channel. Test API routing, JSON/strict/compressed and malformed body behavior, upload/download bytes, request/version headers, authorization, PAT scope, retries, CORS, CSP, timeouts and trace propagation. Hosting has a 60-second ceiling. Preserve the existing public host and path. [Firebase Hosting rewrites](https://firebase.google.com/docs/hosting/serverless-overview)
3. The current ingress is the fix for #30. The Functions Framework may reject invalid JSON before the app runs. An HTTPS function wrapper or Express middleware cannot intercept that outer parser. If the staged environment confirms the difference, obtain approval for provider-owned malformed-body errors and explicitly revise the supported API contract before cutover, or keep the ingress until a Firebase-only design can preserve the behavior. Keep valid-request compatibility and test MCP handling of non-JSON platform errors. [Current ingress contract](API-INGRESS.md)
4. Run the checked PR and Functions-before-Hosting release with the current ingress available for rollback. Verify custom host, default host, authorized synthetic traffic, parser/denial probes, trace/telemetry receipts and usage. Only after the agreed observation window should a separate reviewed change remove unused ingress resources and IAM grants. No production route, service or billing setting was changed during the Settings preview.

## Transactional email

The enabled worker uses the existing production scheduling interval, with an
isolated five-minute pre-production pilot. Each tick reads a single settings
document and the bounded due indexes. At idle the estimate is roughly 600–900
billed Firestore reads daily per enabled environment, including the reset guard
on periodic cleanup. The daily caps are 30 send attempts, 12 digest computations
and eight optional Gemini selections. One worst-case weekly digest reads up to
242 projected tasks plus two passes over at most 240 unique lead references.
Twelve such digests therefore account for fewer than 9,000 document reads in
addition to base scheduling, transaction, index entries and normal application
traffic. Query overflow skips delivery and never claims a partial total.
Treat the estimate as a design budget. Recheck billable index reads, retries,
idle schedules and provider usage from pilot metrics before promoting.

Quick stage edits reuse one versioned lead PATCH and the existing refresh. Header order and custom type changes reuse one field-options write and its existing audit. Type changes perform zero lead reads or writes to migrate saved values. These controls add no idle requests.

Default enrollment uses up to six member reads, twelve account/preference
reads, and up to nineteen writes per temporary worker pass. It adds no
persistent read after the cursor is complete. First-time member activation
can add two reads and up to three writes. Delivery volume can increase as
more users receive mail. Existing daily caps and provider quotas still apply.

### Product choice renames

Each rename page uses up to two single-field indexed queries and returns at
most 41 matching rows. It updates at most 40 leads, with existing lead
freshness and index maintenance writes. The worker processes up to six
pages per five-minute pass. The idle check adds one read per pass, about 288
reads per day. No lead collection scan, per-lead polling, or new scheduled
service is needed. Exact multi-select filters use the existing scoped residual
scan of at most 1,000 records per page. Other indexed filters narrow that scan.

### Release announcement budget

With announcements off, the existing email worker adds zero reads. When enabled,
one workspace progress read per quarter hour checks whether the published build
has already been announced. While staging, one transaction reads progress and
policy and scans up to six member records and release preferences, adding two queue writes per recipient
and one cursor write per batch. Staging is capped at twelve recipients a day and
delivery shares the existing thirty-attempt daily cap. No Gemini calls or new
scheduled function are needed. Measure per-release volume in the production pilot.

### Email Beta budget

Disabled by default. The browser makes no inbox or lead timeline reads while
disabled. When enabled, a list request scans at most 25 thread summaries and
batch-checks at most 25 current leads. Opening a thread reads 25 messages and
marks its latest unread entry once. Refresh and pagination are explicit.
New thread previews add at most 160 characters to each existing summary.
Sanitized markup adds at most 48,000 characters to each message, up to 1.2
million HTML characters per 25-message detail page. The reader only initializes
open HTML messages. The production build loads the editor on first compose or
reply (about 141 kB gzip). No polling, extra Firestore reads or automatic
resource requests are added.
The existing worker reads at most six delivery jobs and two deletion jobs per
run. Each deletion batch removes up to 40 messages. Beta permits up to 10 send
attempts and accepts up to 60 inbound messages per UTC day. Sends count toward the existing shared 30-attempt email budget.

### Shared lead artwork

Avatars add no Firestore joins, indexes or scheduled reads to lead lists. A save
reuses the existing scoped lead read, transaction, audit and revision writes,
with one replay receipt and a bounded committed event. Avatar edits reuse lead
source invalidation and preserve score evidence. Browser focus checks use the
existing opt-in revision response, at one additional point read per focus or
sign-in check. Public immutable artwork uses the browser cache and at most 25
distinct in-flight loads per catalog version. The bundled previews total 27,378
bytes before encoding and require no network requests.

## Calendar task range budget

Calendar ranges reuse the task list's existing dueAt/id indexes and request
limits. Each page scans at most `limit + 1` task documents and batch-reads
at most `limit` distinct linked leads and `limit` responsible members, plus
existing request policy reads. The default page bound is 91 documents before
policy reads and index-entry billing. A small date envelope also covers
legacy ISO timestamps saved with explicit offsets. Out-of-window candidates
are discarded before any associated records are read. All pages are read-only.
Measure total pages and billed reads for a dense Calendar window in pre-prod
with the synthetic client in #274.

A requested iCalendar snapshot reads up to 101 tasks and 100 distinct
lead policy records, plus membership and workspace policy checks. Scope and
projection are checked together in a read-only transaction. No background
fetch, credential delivery, scheduler or Firestore write is added.

## Profile activity budget

The existing call write reuses its preference read. It adds one summary read
and one write inside the call transaction. A shared completion adds a two-
document batch read and one summary write. No other activity adds these
operations. Opening Profile reads the two documents plus existing auth and
policy reads. One aggregate document per member retains up to 98 daily counts
and historical streak totals. No new listener, scheduled job, index or
backfill. Measure actual reads and transaction retries in pre-prod before
promoting v2.19.0.

### Calendar feed budget

Per refresh, budget one lookup for an unknown well-formed link. Valid links
read the gate, owner, membership and policy plus the existing indexed 30-day
query (101 candidate limit, at most 100 distinct leads). A 304 saves bytes,
not database reads. No fetch writes, scheduler or new worker. A shared limit
of 60 requests per minute per API instance bounds bursts. Measure actual
provider refresh intervals and reads before production approval.

On 26 December 2026 IST, Query Explain in the isolated preprod database
charged one minimum read for an empty owner window and 35 document reads
on each of two 35-task queries. Both charged zero index entry reads. These
are task-query costs alone. All temporary fixtures were removed. For a
valid refresh budget five point reads (token, gate, owner, member and
workspace), the query, one read per distinct linked lead and the field
dictionary when leads are projected. With 100 tasks and one shared lead,
budget 107 reads before retries. Even an unchanged ETag needs current
permissions. Measure actual provider polling separately before rollout.

## Workspace tables and lead data

The choice dictionary adds a settings read to independent choice-backed queries. Transactions share a snapshot. The tables only request another page near their last row. Photo downloads start on visibility and use private file reads. One authenticated content request starts per visible mounted photo, up to 128 KiB each. Toggling illustrations does not repeat that request. Shared summaries reuse authorized rows. Initials need no network reads. Previewing the crop is local. Saving uses the existing reservation and content requests followed by a workspace refresh.

Table filter suggestions use the field catalog, permitted member directory and
source values already in memory. Typing, arrow navigation and editing a draft
add zero backend reads and writes. Apply uses the existing paged list request.
Global search can still scan up to ten sparse pages before the next continuation.

Serial numbers and Back navigation use the mounted worksheet with no new API
requests for positioning. An existing detail refresh after an edit or revision
revalidates the loaded results instead of truncating them to the first 30.
It can request up to 100 results per call and stops at the previous result
count or request budget. For example, refreshing 144 loaded leads takes two
requests on a dense list. Sparse queries can return fewer matches and retain
a continuation. No new polling, persistent storage or writes are required.

For v2.22.0, opening Subscribe adds two status reads (owner and gate) beyond
authentication. The closed dialog makes none. Keep the shared 60 requests per
minute per API instance pending evidence. Over at least 24 hours record peak
one-minute requests per instance, 429 counts, conditional refreshes, query
sizes and billed reads. Include invalid traffic and retries. For example,
20 members polling three clients simultaneously could consume all 60 slots.
This is a burst scenario, not a measured rate. Hold activation if the peak
leaves insufficient headroom or exceeds the read budget. Review per-link
fairness before increasing the shared ceiling.
