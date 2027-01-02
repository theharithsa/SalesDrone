# Changelog

Application versions follow the [weekly release policy](docs/RELEASE-GOVERNANCE.md#weekly-production-cadence).
API contract versions track compatibility independently.

Confirm the published version and date in [GitHub Releases](https://github.com/theharithsa/SalesDrone/releases).

## Pending security updates

- Updated file matching, archive and YAML dependencies in the build tools and the Functions deployment package.

## [Unreleased]

- iPhone reminders use a generic lock-screen alert that expires after one hour. Opening the alert takes you to the related task or lead after access checks.

## [2.22.0] - 2027-01-03

### Calendar
- Calendar → Subscribe shows whether private links are available. Production subscriptions are paused. Download .ics still makes a one-time copy.
- Separate the two environments’ link addresses and log privacy checks. While paused, links stop refreshing and members can still revoke them.
- Check rescheduling, completion, reopening and cancellation through the task API. Provider verification remains a separate release gate.

## [2.21.0] - 2026-12-26

### Changed
- Clarify which tasks and reminders appear in a Calendar download and how to replace an outdated copy.
- Check that signed-out requests cannot access private Calendar data on every pre-production deployment.
- Document CalendarService and test access changes, revoked links and busy schedules in pre-production.

## [2.20.1] - 2026-12-23

### Security
- This security patch updates the libraries that process email content and the tools used to build and deploy SalesDrone. Existing leads, permissions, settings and calendar downloads are unchanged (#384).

## [2.20.0] - 2026-12-20

### Fixed
- Sales stage names now line up on the left in the Leads table and lead header. The menu stays on screen at larger display sizes (#376).
- The pre-production banner no longer pushes the desktop Leads and Companies tables below the viewport (#365, #373).
- The SalesDrone logo stays centered and fully visible when you collapse the sidebar in Safari (#372).
- The Leads table now numbers each row in the current order. Back to leads and browser Back restore your place and highlight the lead you just opened (#370).
- Pre-production now checks that renaming a Product updates the displayed label, preserves other selections and sends one synthetic Dynatrace event without rewriting leads (#355).

### Changed
- Edit lead now saves the assignee and lead details together. Find Do not contact and Archive lead at the end of the editor. Archiving asks for confirmation and discards unsaved edits (#378).
- Forms use consistent spacing and keep actions steady during saves. Posted comments settle into the timeline once, and task confirmations open at the bottom on phones. Enable reduced motion on your device for instant updates (#373).
- Select a lead’s picture or initials to upload, preview and save a photo. Images uploaded through Files stay as attachments and never replace the portrait. Turning off **Illustrated lead avatars** now shows initials only where a photo is missing. Existing photos stay visible.
- Shared headings, field labels and buttons use a compact sans serif across the website. Serif and handwriting choices stay available for reading and writing. Lead files now have an aligned upload toolbar.
- Follow the moving underline in lead activity and task status tabs. The journey highlights a newly saved stage, and pipeline bars grow from a common baseline. Reduced motion keeps changes instant.
- See more leads, companies and tasks at once on desktop. Search tasks beside the status tabs and view recent activity alongside lead details. The phone lead view keeps more room for activity and actions.
- Select your profile for quick access to Appearance and Settings. The menu opens beside the desktop sidebar and slides up from the bottom on phones. Workspace buttons use smaller icons and tighter spacing while keeping full phone tap areas.
- Collapse the sidebar to icons on laptops and touch desktops. SalesDrone remembers your choice. Smaller controls and shorter gaps leave more room for your work.
- Companies shows your accessible lead count, contact, latest call, owner and open shared tasks. Counts marked ≥ continue on the next page.
- Review the pipeline beside outreach on Today. Use compact desktop tables, edit leads in a side panel, and find Settings directly in the sidebar. Existing column preferences are preserved.
- Switch task status with tabs and search loaded tasks on desktop. Open Calendar from Tasks, read task names in Month view and start a reminder from Calendar.
- Lead actions use a compact envelope on phones. The lead avatar picker opens as a scrollable sheet. Workspace headings, table text and controls follow the Astryx type scale.
- Build filters in one bar with suggestions, editable conditions and keyboard controls. Combine lead search with fields, filter companies by name prefix and switch task status from the same control.
- Leads, Companies and Tasks use configurable tables at all widths. The web batch editor and duplicate stage tabs have been removed. Account shortcuts open from the sidebar profile.
- Choose Document, Billing or KYC when adding a lead file. Shared dropdown labels follow renamed choices. Import review checks phone numbers and explains which rows need attention (#349).

## [2.19.0] - 2026-12-18

### Added
- See shared lead tasks and private reminders in Calendar’s Day, Week, Month and Agenda views in your saved timezone.
- Download a one-time .ics file with your own pending tasks and reminders for the next 30 days. Events use generic titles to keep customer details private.
- See your private activity grid and current and best streaks under Settings → Profile. Tracking starts with lead calls you log and shared tasks you complete after the update.

## [2.18.0] - 2026-12-13

### Added
- Choose a shared icon from the lead header. The workspace uses the same icon across supported clients, with a deterministic default when reset.
- Publish the reviewed Product rename image in the handbook and check that every linked screenshot ships with the guide.

### Privacy
- Mask lead IDs and avatar URL queries in browser telemetry.

## [2.17.0] - 2026-12-13

### Changed
- Select multiple products when creating or editing a lead. Existing selections carry over.
- Admins can rename a product choice from Field definitions. Matching selections on active and archived leads adopt the new name.

### Observability
- A completed choice rename records one Dynatrace business event with the number of updated leads.

## [2.16.1] - 2026-12-13

### Changed
- Android clients can request a member-specific revision on the existing profile request to refresh workspace data after changes from another device.
- Updated the archive reader used by ExcelJS to address [GHSA-2756-j7rr-9464](https://github.com/advisories/GHSA-2756-j7rr-9464).

## [2.16.0] - 2026-12-06

### Added
- Admins can assign a new enquiry to an eligible teammate before saving. The default keeps the lead assigned to its creator.
- Lead, shared-task, digest and release emails are on by default for eligible members. Members can turn each category off in Email preferences. Existing opt-outs are preserved.

### Security
- Updated transitive process-launch and WebSocket dependencies to address critical audit findings.

## [2.15.0] - 2026-11-29

### Added
- A product homepage at sign-in with tightly cropped workspace previews, sections for email, lead intelligence, reminders, import and export, and appearance, plus Mac and Android installation instructions.
- Email Beta adds an Astryx inbox, lead-linked replies and timeline history. Admins control pilot access. It starts off in new workspaces. The production pilot is open to Admins after verification of outbound delivery and replies in the same thread.
- Send a branded release announcement with highlights and a link to the full notes when workspace email and release announcements are enabled.
- Change the sales stage from an anchored dropdown in the Leads table, on mobile lead cards, or in the lead header. Admins can order extra header fields and choose Phone number for new or existing custom fields. Saved values carry over when a custom field changes type.
- Workspace email controls, synthetic template previews and delivery history, plus email preferences for each member.
- Optional access, lead and shared-task email notifications with independent daily and weekly task digests.
- Shared-task assignment for eligible team members and a completed-week task view linked from the weekly recap.
- Resend delivery with signed receipts, a scoped pilot, bounded retries and verified task facts for AvinyaIntelligence takeaways.

### Changed
- Use Astryx Neutral Figtree by default, use Astryx calendars in date fields, and align sidebar indicators.
- Add a captioned product tour to the signed-out homepage.
- Present Leads, Tasks, Reporting, and Email in one interactive homepage walkthrough. Align the smaller Appearance and Book mode previews and keep full-resolution viewing available.
- Match every homepage screenshot to the active light or dark appearance, add reduced-motion-aware transitions, and show an animated drone mark while SalesDrone starts.
- Use the SalesDrone drone mark in the collapsed sidebar, browser tab, installed web app, and push notifications.
- Apply shared Astryx Neutral surfaces, control sizes and field labels across the workspace. Align the Leads filters and stage controls, simplify sign-in, and give custom field editing the same layout as other forms.
- Email Beta uses an icon-only formatting toolbar, clearer recipient and subject rows, previous and next conversation controls, and Cmd/Ctrl+Enter to send.
- Email Beta adds a three-pane desktop inbox, a separate conversation view on phones, rich formatting while composing, and an isolated reader for HTML replies.
- Email templates share the SalesDrone drone mark, Open Sans typography, and Astryx Neutral layout and spacing.
- Admins can select a simulated delivery or bounce from the pre-production email preview.
- Includes the Astryx Import enquiries experience for workbook mapping, review and job history.

### Fixed
- Use the full Lead journey card for the stage path and keep horizontal scrolling on narrow screens.
- Pre-production can route Beta replies and transactional receipts through its existing signed Resend webhook.
- Show lead header dates in day-month-year form, such as 27 Nov 26.
- Email templates show a white drone mark in clients that support dark-mode styles and a high-contrast fallback elsewhere.
- Signed Resend callbacks now reach the API through Hosting so delivery history can show the provider’s final status.
- Repeated pre-production deployments of the same commit use a separate build archive for each workflow run and retry.
- Pre-production email worker updates preserve the private scheduler’s access and check that anonymous callers are denied.

## [2.14.1] - 2026-11-29

### Changed
- Migrated Import enquiries to Astryx. Upload, column mapping, review and import history share a clearer layout, with touch-sized actions and a scrollable workbook preview on phones.
- Refreshed the workbook guide with updated desktop and phone views.

## [2.14.0] - 2026-11-22

### Added
- Custom lead fields can allow multiple choices. Admins can convert an existing Product dropdown while keeping saved selections. Filtering and Excel updates support the new field type.
- Companies groups active leads by company. Open an organization to see its leads or add a new enquiry with its company filled in.
- Lead fields display N/A when empty. Excel keeps those cells blank for the next update.
- Exported workbooks now carry each lead ID and version. Import recognizes them, matches current sales stages, and prompts once per unfamiliar stage. Repeated uploads preserve recorded comments, and later team edits go to review.
- Opening a lead starts on All, with comments, calls, shared tasks and linked reminders together in one timeline.

### Changed
- Added a separate SalesDrone pre-production environment for synthetic data and a verified promotion path through GitHub Actions.
- Successful pre-production deployments report their exact build to Dynatrace with a pre-production environment label.
- Added an opt-in browser check for pre-production. It sends timing data directly to its own Dynatrace frontend.
- Added an on-demand pre-production check that verifies a synthetic lead's committed event delivery and cleans up the fixture.
- Updated the SDLC guide with the live pre-production path, weekly production releases, build identification and urgent patch policy.
- Refreshed the README, security policy, product, Settings and API guides. Added reviewed synthetic captures for the lead timeline, Companies, workbook updates and Product multi-select.
- Recorded the App Launchpad v1.14.0 audit and documented the production release review.

### Security
- Production Functions use a dedicated identity scoped to the production Firestore database, attachment bucket and required secrets.
- Patched alerted glob, minimatch, and UUID dependencies in the workspace and Functions install paths.
- Updated the Firebase CLI and its Pub/Sub dependency to resolve OpenTelemetry Core advisory GHSA-8988-4f7v-96qf in the development toolchain.

### Maintenance
- Updated the Firebase web SDK and CLI, Lucide icons, and test dependencies. Development and CI now use Node 24. The deployed Functions runtime remains Node 22.
- Added lint checks for existing TypeScript escape hatches and unexplained error handling. Verification checks the OpenAPI artifacts without rewriting them.

### Fixed
- Browser API failures retain their HTTP status, and comment editing reports when a stale lead could not be refreshed.
- Production promotion validates the pre-production receipt checksum and its exact run, attempt, version, commit and source tree.

## [2.13.11] - 2026-11-14

### Fixed
- Documentation publication now waits for the exact uploaded Pages artifact to become visible and uses a unique name for every workflow attempt. This prevents missing-artifact and duplicate-name failures during retries.
- Restores publication of the illustrated SDLC guide and planned pre-production roadmap after the v2.13.10 app deployment.

## [2.13.10] - 2026-11-14

### Changed
- Explain every delivery handoff with inputs, actions, outputs and gates, plus a worked example, runtime walkthrough and glossary for new developers.
- Document the planned pre-production environment and ordered implementation issues, clearly separated from the current deployment flow.
- Design the SDLC guide with a chapter sidebar, connected delivery map, explicit failure branches and a GitHub Actions dependency diagram.
- Add an illustrated SDLC guide covering the SalesDrone release pipeline, Firebase request path, GitHub workflows, Dynatrace evidence, and developer tools and skills.

## [2.13.9] - 2026-11-13

### Changed
- Redesign the public roadmap and release notes with Astryx, a searchable archive, and clearer individual release pages.
- Illustrate upcoming work and show how workspace isolation and migration lead to the invoicing pilot and signup decision. Add the full Astryx workspace redesign to the roadmap.
- Refresh public upcoming features from approved GitHub issues and keep their planning status separate from shipped changes. Wrap action labels at larger text sizes on mobile.
- Apply the Astryx documentation design to the product handbook with a mobile topic list, searchable workflows, and reviewed demo images.

## [2.13.8] - 2026-11-13

### Changed
- Update Java setup and ESLint global definitions used in CI.
- Update the Hono development dependencies and align the XML parser update across both npm lockfiles.

## [2.13.7] - 2026-11-13

### Changed
- Add a public roadmap with sprint windows and prerequisites, plus a filterable release index and individual version notes linked from the guide.
- Refresh the illustrated guide and product handbook for full-page leads, shared tasks and member export permissions, with current synthetic desktop and phone screenshots.

## [2.13.6] - 2026-11-12

### Fixed
- Give the full-size hosted API parser probe enough time to finish uploading before checking its 413 response.

## [2.13.5] - 2026-11-12

### Fixed
- Reject saved write-response retries after seven days and clear expired response bodies in bounded batches. Keep used keys reserved to prevent duplicate writes.

## [2.13.4] - 2026-11-12

### Fixed
- Backfill one-day Firestore expiry for legacy dashboard AI and push-test counters in bounded batches.

## [2.13.3] - 2026-11-12

### Fixed
- Clean up terminal reminder delivery records and device receipts after 90 days in bounded batches. Preserve pending delivery and retry records.

## [2.13.2] - 2026-11-12

### Fixed
- Stage and verify Firebase Hosting before updating the backend, then promote the exact tested version.
- Document how to recover from a partial deployment.

## [2.13.1] - 2026-11-12

### Fixed
- Expire new dashboard AI and push-test rate counters with a one-day Firestore TTL.

## [2.13.0] - 2026-11-11

### Added
- Let Admins allow or block lead exports for individual members in People & access.

## [2.12.2] - 2026-11-11

### Fixed
- Keep the Tasks register aligned on wide panels and group task details into compact rows on phones.
- Open mobile Leads search and filters from the title row and keep batch editing on wider screens.
- Show one AI badge on the dashboard snapshot and align the About SalesDrone cards to the same edges.
- Turn the Book mode lead index one sheet at a time with scroll, swipe, keyboard and page controls. Only the changing sheet curls. The workspace navigation, headings, filters and page controls stay outside the animation. Dashboard uses the same turn across four sheets.

## [2.12.1] - 2026-11-11

### Changed
- Redesign Book mode as a handwritten notebook across the workspace, with bound paper pages, bookmark navigation, a dashboard ledger and ruled form fields.
- Keep the lead index and page turns usable on phones and desktops, with reduced motion and focus restoration.

## [2.12.0] - 2026-11-11

### Changed
- Refresh the SalesDrone wordmark with a drone symbol that follows your accent. Retain the original compact icon and favicon.
- Add five personal palettes, including Black & white, and self-hosted Open Sans, Source Serif 4, Patrick Hand and Caveat.
- Give Book mode a scrollable lead index, paper workspace surfaces and reduced-motion-aware page turns.

## [2.11.0] - 2026-11-11

### Changed
- Add Admin controls for member lead exports and AvinyaIntelligence under Settings → Leads Management → Feature access. Both permissions start enabled.

## [2.10.5] - 2026-11-09

### Changed
- Connect the existing GA4 stream to opt-in workspace page counts. Control sharing under Settings → About SalesDrone. Lead records, search terms and account details are excluded.

## [2.10.4] - 2026-11-08

### Changed
- Use request-based billing with zero minimum instances for the API ingress.
- Flush bounded ingress telemetry before completing the HTTP response. Validate the tagged revision’s billing and API contract before sending it production traffic.

## [2.10.3] - 2026-11-08

### Changed
- Use consistent Material 3 workspace headings and place chart grouping, Team date controls and Hygiene scan scope beside the content or action they affect.
- Link directly to import history and identify the current import step. Clarify Assistant actions and distinguish loaded notification counts from the full inbox.
- Give full-page lead details a semantic record heading while preserving the contact layout and compact Leads and Tasks controls.

## [2.10.2] - 2026-11-08

### Changed
- Replace the Settings selector with a searchable Material 3 directory and focused mobile pages. Make Field order and Lead page header direct destinations, with a fictional live header preview and explicit save/discard actions.
- Reuse eligible workspace reads briefly in tab memory, keep inbox polling stable across page changes, and pause hidden-tab score polling.
- Add a FinOps review requirement, Firestore cost attribution and Firebase ingress migration plan, plus API and MCP design guidance.

## [2.10.1] - 2026-11-07

### Fixed
- Make the whole mobile navigation drawer scroll, including Settings and the account footer.
- Keep the interface font picker and task actions within their panels at narrow widths and custom display scales.
- Align lead card titles and reorder controls, tighten desktop spacing, and show a lead-specific loading state.
- Group extra lead header values beneath the name and make recognizable phone numbers tappable in the monospace phone style.

### Changed
- Give Field order and Lead page header dedicated settings. Add field search and shortcuts to Lead fields.
- Export recorded notes in chronological order as numbered comment columns on each lead row.

## [2.10.0] - 2026-11-07

### Changed
- Leave Enquiry source unselected in the dropdown, make Customer name optional and require a phone number for new manual enquiries.
- Search lead fields and recorded comments from the Leads search bar. Include matching leads’ recorded comments on a separate Excel sheet.
- Open every lead as a full page with Comments selected, show stage and assignee as read-only labels, and let members reorder the Journey, Details and Activity cards.
- Let Admins arrange enquiry fields and Leads columns, choose extra lead header fields and apply the workspace field order to Excel exports.
- Require a comment to reschedule, complete or reopen a task. Show recent changes on the task and preserve the responsible person on reopen.
- Offer Last 24 hours, Last 7 days, Last 30 days and custom dates in Team activity.

## [2.9.6] - 2026-11-06

### Fixed
- Replace count-only HTTP error reporting and summary-metric percentiles with weighted rate queries, mean latency and explicit-bucket p95.
- Deliver a generated offline runtime/deployment notebook, versioned detection policies, read-only tenant validation and a synthetic failure/recovery signal probe. Tenant installation and notification routing remain owner-managed.

## [2.9.5] - 2026-11-06

### Fixed
- Preserve administrative task kinds in committed telemetry and identify manual note follow-ups from their saved result, with API-level privacy regressions.
- Add the separate Firestore aggregate-count indexes required by worker backlog/lag health probes; keep existing delivery drain indexes.

## [2.9.4] - 2026-11-06

### Changed
- Add correlated application stages, typed API/vendor errors, database collection/attempt timing, Gemini usage and worker backlog/lag reporting; suppress idle completion noise.
- Preserve transactional audit capture during telemetry SDK outages and add privacy-safe semantic lead, activity, task and import events with genuine asynchronous trace links.
- Fix browser API outcome reporting and record bounded user intents, caught/render/global failures without exporting customer text; use valid underscore RUM property keys and preserve W3C tracestate through the ingress.
- Replace classic deployment markers with native Dynatrace SDLC events carrying service, commit and workflow identity. Add production-filtered diagnostic queries, detection definitions and an explicit tenant/RUM verification runbook.

## [2.9.3] - 2026-11-04

### Changed
- Migrate the shared frontend pipeline to Vite 8.3.5 / React plugin 6.2.1 with Rolldown/Oxc, preserving prior browser targets.
- Use native TypeScript 7.0.2 for app checking/builds with explicit compiler selection and the supported TypeScript 6 API alias for lint tooling.
- Migrate main lint to ESLint 10.14.0; retain every accessibility check in a supported ESLint 9 workspace and combine both passes under the unchanged warning baseline. Add real compiler, hooks and accessibility rejection regressions.

## [2.9.2] - 2026-11-04

### Changed
- Integrate reviewed SHA-pinned GitHub Actions updates, Vitest 5.0.5, Firebase JS 13.1.0 and Firebase CLI 15.34.2. Keep Node 22, Vite 7, TypeScript 5 and ESLint 9; leave coupled major migrations open.
- Verify the Firebase client Google sign-in, forced token refresh, unapproved-member isolation and sign-out against the Auth emulator; preserve individual component-test reporting.

## [2.9.1] - 2026-11-03

### Changed
- Move the MCP package, protocol tests and npm ownership to the standalone theharithsa/salesdrone-mcp repository.
- Add a root MCP badge and migration link; retain all versioned API read scopes, policy and emulator coverage without customer-data changes.

## [2.9.0] - 2026-11-03

### Changed
- Add the independently versioned @theharithsa/salesdrone-mcp 1.0.0 stdio package with 21 read-only HTTP tools, bounded pagination, strict inputs and redacted failures.
- Add opt-in Admin team:read and people:read token scopes plus scoped shared-lead task reads; preserve Google-only people administration and recipient-private reminders.
- Verify real MCP protocol/API access, revocation, packed contents and Auth/Firestore policy using synthetic data.

## [2.8.2] - 2026-11-03

### Changed
- Use a consistent light Material 3 API portal with readable endpoint paths, filter input, labels, schema tabs, code examples, icons and authorization controls. Keep narrow operation rows and long schema text readable without changing API contracts or credentials.

## [2.8.1] - 2026-11-03

### Fixed
- Correct the laptop/tablet handbook captures to show Leads, matching their captions and demonstrating the compact grouped navigation.

## [2.8.0] - 2026-11-03

### Added
- Admin Team overview with current workload, recorded comments/calls, distinct leads worked, stage changes, task progress and member activity linked to leads. UTC period controls, inactive membership, bounded reads and fresh access checks preserve reporting meaning and privacy.
- Named Assigned to filtering on desktop/mobile Leads, including Unassigned and inactive members, with matching literal assignment filtering in exports.

### Changed
- Compact Material 3 sidebar with grouped product navigation, shared quick-navigation/route registry, independent product scrolling and retained phone touch targets. Team subviews stay inside one destination for future module growth.

## [2.7.2] - 2026-11-02

### Fixed
- Show accessible shared lead work on the main Tasks page, including linked lead and responsible person. Lead editors can complete or reschedule; recipient-only title/delete/cancel controls and private personal reminders retain their boundaries.
- Use the canonical Material monospace phone utility in lead headers; the previous undefined class inherited the body font.

## [2.7.1] - 2026-11-02

### Added
- Show a tappable phone number beside the company or Independent enquiry in lead headers.
- Share lead-linked tasks with everyone who can read that lead, show the responsible member, and let lead editors complete or reschedule pending work. Personal reminders and delivery recipients stay private.
- Extend the read-only Lead Assistant with permission-filtered business queries across lead tasks, notes, calls, stage changes, import summaries, personal Hygiene reports, file metadata and current scores. Private chats, reminders, credentials and account data are excluded; saved results are invalidated when source data or access changes.

### Fixed
- Add the shared task index with the store adapter’s id tie-breaker; reuse the existing state-filtered index.
- Document signed pagination and the mandatory retry header on shared lead task endpoints in Swagger, preserving typed task responses. Runtime task permissions and behaviour are unchanged.

## [2.7.0] - 2026-11-02

### Unpublished candidate
- Hosting publication was cancelled after a production-index review. The features and corrections are included in v2.7.1; no v2.7.0 release tag is recycled.

## [2.6.7] - 2026-11-02

### Fixed
- Show current linked lead names and company details in a dedicated Tasks column, with links to the full lead page and a stacked phone layout. Names no longer depend on the currently loaded Leads page.
- Make Reschedule directly available on pending task rows. Preserve private ownership, optimistic versions and stable retry identity when saving a new time.

## [2.6.6] - 2026-11-02

### Fixed
- Show compound Lead Assistant results in one conversational reply, with scope and supporting details tucked into an optional disclosure. Preserve partial/setup messages and independently paged matching lists.
- Restore the shared responsive page gutters for Lead Hygiene so headings, options and report panels align inside the workspace.

## [2.6.5] - 2026-11-02

### Fixed
- Keep Assistant conversations usable after lead/reporting settings change: redacted stale answers retain their original question timestamp, so asking again alongside prior results does not crash the workspace.

## [2.6.4] - 2026-11-02

### Changed
- Return requested configured field values directly from current scoped matching records, with bounded projections and explicit missing values.
- Answer compound Lead Assistant questions with up to four validated read operations, independent exact counts/lists or focused setup clarifications, and separate paginated result sets. Keep dynamic field/stage meanings, current access and source checks, and bounded cited RAG.
- Include actual ingress and emulator case results in CI telemetry. Reconcile every test suite against runner totals and fail incomplete/empty/malformed receipt evidence instead of silently accepting it.
- Publish API 1.24.0 with additive answer parts and a result-part selector; preserve existing single-answer requests and privacy controls.

## [2.6.3] - 2026-11-02

### Changed
- Restore login by allowing the exact Firebase App Check JavaScript SDK token-exchange origin in every SPA CSP header and HTML meta fallback. App Check enforcement and membership checks remain enabled.
- Regress all SPA policies against the installed SDK endpoint; document why prior CSP-only checks missed the failure.
- Keep the AI settings permission test on one injected clock so its fixture token cannot expire against wall time.

## [2.6.2] - 2026-11-01

Milestone #12, issue #106: complete the six-fix milestone #6 rollout from PR #104.

### Fixed
- Move ingress identity checks from Cloud Run's reserved `/healthz` path to shared `/ingress-health`. Reject provider HTML/status and mismatched version/SHA safely before Hosting cutover.
- Complete safe archive restoration, author/Admin corrections, outreach-only cancellation, SPA CSP and pre-parser ingress normalization introduced in the partially activated 2.6.1 candidate below.

### Delivery history
- The first 2.6.1 attempt deployed the five Functions and ingress, then stopped at the managed health-path check before Hosting. Hosting stayed on 2.6.0 and no 2.6.1 Git tag/release was published. This forward patch preserves that history and all parser, security, revision and telemetry gates.
- All five unauthenticated transport probes passed against the deployed 2.6.1 ingress during diagnosis. Tenant searches remain separate from HTTP receipts; the configured CLI OAuth credential is missing.

## [2.6.1] - 2026-11-01

Milestone #6: correctness and security fixes (#4, #14, #15, #21, #27, #30). This candidate was partially activated but not published as an app release; the completed rollout is 2.6.2.

### Fixed
- Restore archived leads from Settings with current access/version checks, retained contact ownership and suppression, an attributed timeline entry and no restarted outreach. Accessible archived duplicates point to Archives without disclosing inaccessible records.
- Restrict note/call corrections to the original author or an Admin, while retaining current capability/scope checks and revision history.
- Archive and single/batch reassignment cancel Pending outreach tasks only. Private administrative tasks retain their state and remain subject to current delivery eligibility.
- Add a dedicated bounded Cloud Run ingress before Firebase’s managed JSON parser. Malformed/oversized JSON returns safe request/version-tagged errors; auth, App Check, binary uploads and domain policy remain in the existing API.
- Add a compatible SPA Content Security Policy, externalize appearance initialization and retain managed HSTS and the stricter API portal policy.

### Operations
- Register the ingress service playbook, isolated build/runtime identities, immutable container builds, transport regression cases and sanitized OTel/deployment evidence. API contract advances independently to 1.23.0 (92 operations).

## [2.6.0] - 2026-10-31

Milestone #5: Lead Hygiene, Lead Assistant and release governance. Publication requires completed scope and PR/CI acceptance.

### Added
- Material 3 Assistant design proposal: focused conversation page, rounded composer, on-demand history, compact lead results and collapsed source evidence. The dedicated page connects to private conversation APIs; development-only proposal data is fictional.
- Lead Hygiene: resumable full-list checks, shared-contact groups with record-level review, field/index issues, configured archive-review candidates and optional grounded summaries.
- Lead Assistant: validated standard/custom-field filters, paginated matching leads, recipient-private calendar reminder queries, exact distributions, versioned cancellation and private retained chats, exact scoped lead/conversion counts and source-verified semantic retrieval for recorded-note insights. General knowledge, web access and data mutations are outside its scope.
- Admin settings for outcome-stage meanings, inactivity thresholds, reporting timezone and opt-in knowledge indexing. Members need explicit scoped feature grants; Admins receive access by default.

### Fixed
- #100: Remove a duplicate Assistant request index that blocked the first deployment before Functions/Hosting. Reject duplicate index declarations locally and in CI. Recovery retains the unpublished candidate version only after verifying the exact failed run, older live release and absent candidate tag/release.

### Security and operations
- Milestone-scoped release planning holds publication while required issue scope remains unfinished; review iterations retain one candidate version.
- Current membership, assignment, source/configuration revisions and reset locks invalidate stale research results. Reports/chats remain until explicit deletion; reset clears derived records.
- API 1.22.0 adds Google/App Check-only research contracts. Incremental index jobs commit with source writes; no provider call runs inside a transaction. New request/worker/outbox signals exclude customer text.
- Historical monthly conversions are explicitly observed/partial when import transition dates are unavailable; calendar boundaries use the configured timezone.

## [2.5.3] - 2026-10-31

### Fixed
- #93: Restore Sales Stage as an explicit personal dashboard grouping even when hidden in enquiry forms; retain Automatic fallback and hidden import-destination restrictions.
- #93: Use current Admin-configured custom stages in edits and dashboard groups; Refresh workspace reloads field choices from other sessions.
- #93: Permit stage/detail changes on separate enquiries that already share a contact. Reject newly acquired duplicate contacts and preserve atomic contact indexes, versions and stage history.
- #93: Keep closed dialog dropdowns CSS-sized so Country Code and custom field values no longer overlap their inset labels; retain native open menus.

## [2.5.2] - 2026-10-31

### Maintenance (same version; identified by commit and workflow run)
- #90: Explain temporary import/lead-write blocking during cleanup with fixed safe guidance and Retry-After; retain maintenance locking and generic redaction for unrelated server errors.
- #92: Hide numeric points for unrecorded score factors, space reported points separately from wrapping labels, use dashes for unscored component totals and avoid negative-zero risk. Scoring calculations and evidence are unchanged.

### Fixed
- #88: Make dashboard titles, descriptions and notes follow the selected field label, including Zone, Enquiry source and custom fields. Describe current distributions without pipeline-movement wording; wrap long labels on narrow screens.
- #88: Keep all compatible active status destinations visible, including fields already mapped to workbook columns. Show mapping conflicts with direct focus links, block validation until resolved, and prevent additional-field setup from reusing the selected destination. Preserve source data through reviewed fields or explicit exclusions.

## [2.5.1] - 2026-10-31

### Fixed
- #86: Put missing-category helper text on its own line in pipeline cards and the composition legend. Clamp primary labels independently so Not recorded and Missing value remain distinct at phone and desktop widths.

## [2.5.0] - 2026-10-31

### Added
- #83: Discover every populated unmatched import column, review reusable text-field names, reuse existing IDs on repeat uploads and create missing fields through Admin-only versioned field settings. Preserve literal codes, comments and reviewed import updates; non-admin importers must map or explicitly exclude unknown columns.
- #84: Save a personal pipeline grouping on Today. Use Enquiry status when Sales stage is hidden, with active custom text/dropdown fields, scoped counts, missing-value filters and a bounded Other values bucket. Existing workflow/KPI semantics stay unchanged.

### Fixed
- #82: Separate import column headers from position metadata with compact selectable rows. Constrain customizable popup menus to their trigger/viewport, give desktop filter-dialog selects adequate width and use native pickers inside modal dialogs for keyboard compatibility.
- Default new import status mapping to Enquiry status, with a selector for another available category/custom field, original text in import history and compatibility for existing jobs/API clients.
- Preserve enquiry-status text without requiring stage mapping when Sales stage is hidden; blank stage cells and status-only updates do not reset existing workflow stages.

## [2.4.1] - 2026-10-31

### Fixed
- Resolve the non-interactive Firebase deployment model from the shared runtime default when the optional GitHub override is unset. Reject missing/invalid deployment parameters and cover Firebase CLI parameter resolution directly (#34).
- Publish the 16 fixes described under 2.4.0. Its first deployment activated rules/indexes/TTL but stopped before updating Functions or Hosting.

## [2.4.0] - 2026-10-31

Source changes merged; the initial application deployment did not complete. These changes ship with 2.4.1.

### Added
- #36: Add case-sensitive Exact match for source, sales stage and custom dropdowns. Push every Exact condition into indexed Firestore equality queries; retain existing Equals semantics, assigned scope, report filters and signed pagination. No lead-data rewrite or backfill is needed.

### Fixed
- #6: Store rate-limit expiry as Firestore timestamps, enable TTL, convert legacy counter strings in bounded resumable batches and wait for the policy to be active during deployment. Import-detail retention is unchanged.
- #22: Record one actor-attributed archive activity atomically with the lead transition; repeated archive requests do not duplicate timeline entries.
- #29: Require a stable production cursor secret at API initialization; retain isolated local/emulator fallback and cross-instance cursor compatibility.
- #34: Resolve one shared Gemini model default/runtime parameter across reminder, scoring and dashboard adapters; remove the workflow's competing default.
- #38: Batch-read distinct task-linked leads while preserving recipient privacy and current lead-access checks.

### Engineering
- #41: Add ESLint for backend/scripts/TypeScript, hooks and accessibility. CI rejects errors and warning increases over the reviewed existing UI baseline; this does not claim every legacy hook/accessibility finding is resolved.
- #42: Add weekly grouped Dependabot updates for npm workspaces, the Functions deployment lockfile and pinned GitHub Actions.
- #43: Add Vitest/Testing Library interaction coverage for lead blades, desktop/mobile filters, batch review and CSV import mapping; run in CI with sanitized per-case telemetry. jsdom is not browser/device certification.
- #47: Keep module entrypoints evergreen and move conditional recipes into linked references while retaining API ownership and the established skill-update requirement.
- #48: Reject release-labelled headings and oversized module entrypoints; validate links inside conditional references.
- #49: Prioritize the Material interface owner for SalesDrone web design and narrow imported native/experimental design triggers.
- #50: Diagnose Windows text-file symlink checkouts with explicit repair instructions, without changing Git settings or overwriting files.
- #51: Generate all 23 module catalog entries with the skill tree and reject stale catalogs.
- #52: Give skill prompts module-specific invariants and runnable verification commands.
- #53: Link unresolved module gaps and explicitly distinguish current archive behavior from pending restore/cancellation decisions.

## [2.3.1] - 2026-10-30

### Fixed
- #2: initialize attachment upload PAT scope before binary middleware, retaining explicit scope and post-upload revocation checks.
- #5: validate archive bodies with a strict positive expected version; reject missing/invalid input as 400 before writes.
- #20: omit lead IDs from duplicate creation errors, preserving contact uniqueness without exposing inaccessible records.
- #30: return stable BAD_JSON (400) and PAYLOAD_TOO_LARGE (413) responses without echoing request content.
- #31: publish Pages documentation only after the deployment job succeeds.
- #73: fix the time-dependent settings-audit privacy test by reproducing an envelope timestamp collision while inspecting only the payload.
- #32: require successful rules, index readiness, Storage, Functions, Hosting and live checks before reporting deployment success.
- Publish API contract 1.19.1 with the strict archive schema and documented parser errors.

## [2.3.0] - 2026-10-30

### Added
- Paginated import history, visible duplicate candidates, row-level comparison and resumable collaborative review.
- Linked workbook updates preserving lead IDs and team edits with previous/current/incoming comparisons, deliberate field clearing and replay-safe discussion revisions.
- Optional non-admin read/write/shared-import grants preserving assigned lead scope. Admin-only explicit detail deletion retains summaries and lead history; details otherwise have no timed expiry.

### Changed
- Advance API to 1.19.0 with reviewed planning, decisions, reports and retention endpoints; preserve legacy owner-only replay.
- Add safe committed import lifecycle counters/events, baseline reset cleanup, indexes, docs and regression coverage.

## [2.2.1] - 2026-10-29

### Changed
- Align lead-header stage and assignment labels/controls; remove inherited section padding/divider and stack workflow fields on compact surfaces.
- Align outreach chart Y-axis labels with SVG gridlines at every width, reserve a dynamic label gutter and keep date labels with the plot.
- Include the v2.2.0 Settings improvements in the production rollout; its workflow was cancelled before publication to incorporate the additional review feedback.

## [2.2.0] - 2026-10-29

### Changed
- Separate Settings field names from supporting text, stack explanatory notices on narrow screens and let button line height grow with enlarged text.
- Replace field-removal text buttons with accessible delete/restore icons. Expand standard-field visibility while retaining required name/date and at least one contact input, preserving existing records and workflow controls.
- Update the field-options contract to 1.18.0, documentation and regression coverage.

## [2.1.1] - 2026-10-29

### Changed
- Center the workspace loading message on mobile and stack the startup spinner above the text without nested horizontal padding.

## [2.1.0] - 2026-10-29

### Changed
- Add a scoped, paginated Archives page in Settings; retain archive dates and fictional demo records without restarting cancelled reminders.
- Add Admin-only lead-data reset with preview, typed confirmation, resumable cleanup, concurrent-write protection, private-file removal and safe progress/audit events. Retain users, permissions, configuration and standalone reminders.

## [2.0.1] - 2026-10-26

### Changed
- Fix full-width lead cards and name/metadata alignment on narrow screens; remove the nested search-field outline.
- Open mobile filters in an Apply/Cancel dialog with draft Reset and focus restoration; retain desktop inline filtering.
- Round shared fields/dropdowns, align branding, reduce the signed-in Avinya mark and compact bottom navigation.
- Enable saved display zoom on mobile while compensating touch targets and viewport-based drawers/dialogs.
- Simplify the mobile lead header: one primary action, secondary actions under More, a compact stage picker and no introductory sentence or stage-chip strip.
- Redesign Tasks with a compact mobile title/action row and status picker, full-width aligned task rows, small completion symbols within touch targets and one menu for secondary actions.
- Replace the gradient theme button with a compact sun/moon pill and solid active-mode indicator; preserve keyboard, System, busy and reduced-motion behavior.
- Move mobile lead selection into a leading checkbox column with aligned names and remove the Avinya logo beside the workspace theme control.
- Extend the mobile navigation selection background around both icon and label.
- Align the outreach chart day value and chevron in a rounded filled selector.
- Complete observability with process/SDK queue/export/flush/outbox health, known lifecycle transition counts, safe CI check/testcase events and correlated reporting signals.
- Repair blocked-storage RUM identities and once-only action closure; document the Observability agent, MCP validation and mandatory PR-first releases.
- Add a reproducible synthetic touch/browser sweep across modules. Local review only; no publication yet.

## [2.0.0] - 2026-10-26

### Changed
- Replace the layered v1 global styling entry with a Material 3 role-based system for sign-in, navigation, dashboard, leads, record workspace, tasks, files, inbox, forms, imports, settings and Swagger presentation.
- Reorganise lead identity/company/stage columns and independently sized conversation/details panes; retain existing permissions and data contracts.
- Add a development-only responsive review canvas and fictional admin settings preview, with focused contrast/presentation tests and a bundle isolation check.
- Address local review feedback with visible table overflow navigation, padded activity/composer sections, non-wrapping blade actions and shared Material filled forms and styled dropdown triggers. Add real-form render checks and fictional form dialogs.
- Switch lead toolbar actions to accessible icon-only buttons when the lead container is narrow, restoring labels on expansion.
- Automatically load lead pages near the list bottom, with retry/fallback controls, overlap protection, stable selections on append and a 96-record synthetic demo.
- Preserve personal font, Book mode and display scale choices. Human design approval received; release and deployment use the full verification workflow.

## [1.9.1] - 2026-10-26

### Changed
- Preserve the selected Files tab when the lead inspector expands into its full page; avoid resetting navigation during the same lead’s asynchronous load.

## [1.9.0] - 2026-10-26

### Changed
- Add loaded-only selection and atomic batch edits for up to 25 leads, with preview, current-version validation, scoped tokens and reassignment side effects.
- Add private Firebase Storage attachments in a Files tab, with type/size/quota checks, progress/retry/cancel, forced downloads and confirmed removal.
- Preserve current membership/lead scope across Storage I/O; add immutable retry and bounded pending/deletion cleanup without permanent download links.
- Extend OpenAPI to 1.16.0 with seven operations and explicit bulk/file token scopes.
- Add Storage rules/emulator/deployment gates, safe dependency spans/committed events, attachment skill, module cases, docs and demo captures.

## [1.8.0] - 2026-10-26

### Changed
- Group lead identity, score, stage and assignee into one responsive compact header; reduce journey spacing and disclose explanations/history independently.
- Add accessible score rings with distinct unknown/zero and explicit reported-risk states; share existing score reads.
- Add personal desktop display zoom 85/90/100/110/125 with default 100, save timing, narrow/touch safeguards and scale-aware blade resizing.
- Extend preferences contract to 1.15.0 with strict validation, older-client preservation and key-only committed audits.
- Add a dedicated testing skill, 22-module case catalog and bounded QA scripts with sanitized evidence; refresh docs, skills and synthetic captures.

## [1.7.0] - 2026-10-26

### Changed
- Add personal Standard, Inter, Source Sans 3 and Lora interface fonts with a draft preview, self-hosted assets and retained licences.
- Keep Standard as the default, preserve Book-mode serif styling and isolate guest/live preferences.
- Tighten activity-card typography and spacing: 15px desktop comments, 16px narrow/touch comments, 13px metadata, complete wrapping text.
- Extend the self-service preferences contract to 1.14.0 with strict font validation, omission preservation and key-only committed setting audits.
- Update product/settings/API documentation, module skills, screenshots and preference security/persistence tests.

## [1.6.7] - 2026-10-26

### Desktop density maintenance
- Compact desktop navigation, top bar, page gutters, lead filters and dashboard cards while preserving readable text and existing fonts.
- Fit more lead columns with 14px table data, tighter padding and shorter rows on fine-pointer desktops; retain larger touch targets elsewhere.
- Remove row/card Edit controls and the Actions column. Edit after opening a lead; keep keyboard access when the name column is hidden.
- Update screenshots, product guidance and module skills; keep v1.6.7 under the explicit maintenance authorization.

### Authorized maintenance
- Align wrapped and missing customer names to the same table-column edge at normal app scale; preserve readable fonts and browser zoom.
- Show one call/reminder action set on the full lead page and one labelled contact-detail list, retaining permitted phone/email links.
- Replace the sidebar reminder banner with a capability-gated navigation row.
- Preserve the original v1.6.7 release tag; identify this deployment by its commit and workflow run.

### Initial release

- Apply shared typography across phones, tablets, laptops and desktops while preserving font families.
- Use content-width dashboard, Settings and dialog grids; fix fractional breakpoint gaps and narrow login overflow.
- Keep chart labels readable outside SVG scaling and add a native day selector for outreach history.
- Improve middle-width and short-window navigation, member rows, compact import file replacement and table spacing.
- Refresh multi-size screenshots, handbook, design rules, module skills and release evidence.

## [1.6.6] - 2026-10-26

### Changed
- Apply a semantic responsive type scale based on Apple HIG, preserving all existing fonts and Book mode.
- Fix mobile lead selection to open the full page; remove the offset-sheet layout, reflow assignment controls and compact identity/journey.
- Group secondary lead filters behind a native disclosure with active counts.
- Document typography/layout principles, refresh synthetic captures and install nine pinned Wondel Design & UX skills through shared .agents discovery.

## [1.6.5] - 2026-10-26

### Changed
- Apply serif fonts throughout Book mode, including controls, tables, headings and chart labels; keep phone numbers monospace and standard-mode fonts intact.
- Add a dedicated Book mode module skill and prompt routing.
- Record durable per-setting audits and privacy-safe Dynatrace audit events/logs, including personal preferences and invitation acceptance. Preserve atomicity, no-op/replay safety, bounded delivery and existing access rules.
- Update the complete settings/handbook/API docs, audit coverage guide, release evidence and demo captures.

## [1.6.4] - 2026-10-26

### Changed
- Keep the private lead task list in Tasks only; remove the duplicate from All.
- Replace small lead suppression/archive links with readable icon buttons, responsive sizing and theme-aware emphasis. Preserve existing action semantics and permissions.
- Update the handbook, owner skills and reviewed demo captures.

## [1.6.3] - 2026-10-26

### Changed
- Add personal Book mode in Appearance & time: warm paper and charcoal palettes, serif reading text and preserved editable workflows.
- Keep Book mode independent from System/Light/Dark and the sunrise/sunset control. Save self-owned preferences through the existing API; older clients preserve omitted values.
- Extend the additive Preferences contract to 1.13.0 with policy/persistence/emulator coverage; update the settings reference, handbook, screenshots and owner skills.

## [1.6.2] - 2026-10-26

### Changed
- Correct business and deployment CloudEvents content types and consistent provider fields for Dynatrace normalization; retain immutable IDs and at-least-once outbox guarantees.
- Add bounded BizEvent delivery metrics and read-only projected outbox diagnostics; a stale worker cannot finalize or count another worker’s lease.
- Animate the sun and moon across the theme toggle horizon, with immediate theme changes, keyboard access and reduced-motion support.
- Document the separate Book mode plan for v1.6.3.

## [1.6.1] - 2026-10-25

### Lead activity tabs (same-version maintenance)

- Default All view includes loaded activity, review information and your private lead tasks. Comments shows notes/imported discussions; new Calls tab shows logged calls only. Five-tab keyboard navigation, empty-state pagination and inline drafts remain available.
- Refresh the product guide, demo captures and module skills. Preserve the original release tag; bind this explicitly requested maintenance to its immediate base commit.

### Maintenance update — same version at the user’s request
- Left-align lead conversation cards and add an inline comment composer with tab-persistent drafts, blank/duplicate submission guards and safe idempotent retries.
- Guard stale activity pagination, route transitions, refresh failures, notification reloads and dismissed form completions.
- Improve long labels, Unicode avatar initials and blocked-storage fallbacks; verify desktop, phone and tablet browser layouts.
- Refresh documentation and screenshots; preserve the original v1.6.1 tag and identify this maintenance deployment by commit/run.

### Changed
- Keep first and last names horizontal on full lead pages; long names wrap without displacing company or stage.
- Adapt the identity header to narrow containers and refresh the handbook/README demo captures.

## [1.6.0] - 2026-10-25

### Changed
- Replace desktop inline lead details with a resizable overlay that leaves table geometry and columns unchanged.
- Add linkable full lead pages with readable comment cards, recipient-private paginated Tasks and actionable loaded-activity Review tabs.
- Add smooth desktop menu collapse, consistent icon cells and Documentation above Settings.
- Publish a searchable module-by-module product handbook with workflows, feature options, permissions, FAQs, service behavior and settings/API links.
- Add a product-guide skill and current-release screenshot verification; refresh affected public demo captures.
- Preserve existing API contract, task privacy, revision/history policy and safe observability.

## [1.5.1] - 2026-10-25

### Changed
- Make the desktop lead blade draggable from its left edge, with keyboard resizing, expand/restore and locally remembered width.
- Show the configured lead journey horizontally in wider blades while preserving actual stage-history semantics.
- Move stage and assignment above lead details/score into a header that remains visible while the blade body scrolls.
- Add a contained 180 ms desktop entrance and a mobile fade, respecting reduced motion and keeping pointer resizing immediate.
- Update feature/settings documentation, permission notes, module skills and release verification coverage.

## [1.5.0] - 2026-10-25

### Changed
- Group Lead fields and Dropdown choices under Manage fields, preserving deep links and Admin-only visibility.
- Publish a complete generated settings/environment reference linked from Settings and the public guide.
- Add a release-readiness skill, JSON/Markdown skill tree, versioned impact plans and stale-documentation gates.
- Verify live version, contract, protected API denial, function revisions and published documentation after deployment.
- Probe real Dynatrace OTLP metrics/traces/logs and validate deployment BizEvent/marker acceptance with sanitized CI evidence and negative tests.

## [1.4.0] - 2026-10-25

### Changed
- Add filtered, selected-column Excel reports from Leads, including all matching pages and custom field labels.
- Add admin Reports & lead access controls for export availability and workspace-wide assigned-only access for non-admins (default on).
- Apply current policy to APIs, report cursors, dashboard inference and reminder/notification workers; invalidate stale client data.
- Use explicitly approved live-member emails as Dynatrace RUM user tags, retain anonymous demo users and hashed backend actors, and handle late RUM script readiness.
- Publish versioned report/settings APIs, scoped token access, documentation and updated module skills.

## [1.3.0] - 2026-10-25

### Changed
- Add workspace-selectable manual or automatic dashboard insights. Automatic mode hides the button, reuses caches and requests once per dashboard visit.
- Group Dashboard insights, Automatic reminders and Lead scoring under expandable AvinyaIntelligence settings, with a grouped mobile selector.
- Preserve existing AI guidance and older clients; expose only the safe mode to dashboard readers.
- Require meaningful affected-module skill updates on every published change through CI.

## [1.2.0] - 2026-10-25

### Changed
- Replace the large dashboard action with a compact Get insights control in the card header, with a mobile touch target and on-demand generation.
- Add Admin-only AI personalization with default fallback, versioned API, cache invalidation, stale-generation protection and privacy-safe audit metadata.
- Allow Admins to rename built-in lead field labels across entry, tables, details, filters and import mapping without changing stored keys or validation.
- Publish OpenAPI 1.10.0 with 49 operations and extend domain/emulator coverage and module guidance.

## [1.1.5] - 2026-10-25

### Changed
- Use the supplied Avinya artwork and its original lettering/colours in light mode, with a white ink rendering in dark mode. Preserve the SalesDrone logo and responsive header.
- Generate dashboard AI summaries only when requested; prevent duplicate clicks, preserve existing summaries on chart refresh, and show the summary snapshot time.
- Use Google Sans for lead first names in expanded details and update the module guidance.

## [1.1.4] - 2026-10-25

### Changed
- Add 18 repository-local module skills with source, API ownership, invariants, diagnosis, tests and deployment guidance for future agents.
- Share policy and release boundaries, expose project skill discovery, and validate metadata, links and ownership of all 47 API operations in CI.

## [1.1.3] - 2026-10-25

### Changed
- Illustrate the About story and README with an original sketch connecting each enquiry, conversation and next step. Keep the image responsive and readable in both themes.
- Add linked Firebase, React, TypeScript, Node.js and Gemini badges; review README setup, import wording, release instructions and the actual SVG chart stack.

## [1.1.2] - 2026-10-25

### Changed
- Tell the SalesDrone story in Settings → About: the familiarity of Excel, the challenge of keeping lead conversations and follow-ups together, the small teams it serves, AI as a starting point, and our mission and internal-use beginnings.
- Present the story with readable typography, a mission callout and responsive spacing.

## [1.1.1] - 2026-10-25

### Changed
- Align all ten guide navigation entries and section headings, including Overview and API integrations. Generate matching numbers from document order and reject mismatched anchors during the documentation build.
- Add linked README badges for the deployment workflow, latest release, MIT licence, public documentation and OpenAPI portal.

## [1.1.0] - 2026-10-24

### Changed
- Add admin-only Personal Access Tokens under Settings → Developer settings, with explicit data scopes, one-time display, hashed credentials, 7/30/90-day expiry, revocation, owner-policy checks and request limits.
- Publish a self-hosted Swagger API portal at /api/docs with all 47 supported operations, per-operation authentication/scopes and complete request/response schemas.
- Document API integration, scoped CRUD examples, concurrency, idempotency, security and token lifecycle. Add independent contract and emulator coverage for integration credentials.
- Keep token management, identity, device administration, workspace security and AI generation Google/App Check-only. Preserve manual reminders and existing browser authentication.
- Include the Firebase CLI App Engine service-account preflight permission in repeatable deployment provisioning.

## [1.0.0] - 2026-10-25

First versioned SalesDrone release by AvinyaTech, part of Avinya Enterprises.

### Added
- Google sign-in, protected admins, permission-managed live access and isolated demo.
- Excel/CSV import with multiple comment columns and resumable chunk commits.
- Enquiry fields, filters, call history, note revisions, assignments and custom fields.
- Manual reminders, Gemini note-driven scheduling, push notifications and read/unread inbox.
- Responsive charts, a stage-count funnel, recorded lead journeys and a notification overlay.
- Gemini dashboard briefs and evidence-linked, admin-configurable lead scores.
- OpenTelemetry traces/logs/metrics, committed business-event outbox and Dynatrace RUM.
- GitHub CI/CD with keyless Firebase deployment and Dynatrace release reporting.
- Illustrated product guide, technical/security/release documentation and demo screenshots.
