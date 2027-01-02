---
name: salesdrone-calendar
description: "Maintain the SalesDrone Calendar and private iCalendar snapshots and subscriptions. Use for date-range navigation, calendar exports and provider compatibility. Task editing and reminder delivery belong to Tasks."
---

# SalesDrone CalendarService

Read [the shared contract](../SHARED.md), [Tasks](../salesdrone-tasks-reminders/SKILL.md),
[Interface](../salesdrone-interface/SKILL.md) and the [Calendar API](../../docs/API.md#private-icalendar-snapshot-contract-1450).
CalendarService is part of the existing Firebase API and workspace, with no separate worker.

## Primary API ownership

- GET /api/v1/calendar/snapshot
- GET /api/v1/calendar/subscription
- POST /api/v1/calendar/subscription

The Calendar gets visible workspace work from the existing Tasks-owned
GET /api/v1/tasks. The due range uses the saved display timezone, an inclusive
start and an exclusive end, and opaque cursors. Current lead access and private
reminder ownership apply. Use the existing tab cache and mutation invalidation.
Keep task writes and reminder delivery in Tasks.

## Calendar workspace

[CalendarPage.tsx](../../apps/web/src/features/CalendarPage.tsx) uses Astryx
controls for Day, Week, Month and Agenda. The date, timezone and status
determine the bounded read. On phones Week uses a date strip with a selected
day timeline. Wider screens show seven columns. Calendar opens the existing
task dialog and restores keyboard focus. A task edit invalidates the same tab
cache and refreshes Calendar through the workspace refresh signal.

## Calendar snapshot

[calendar.js](../../functions/src/calendar.js) projects only eligible pending
tasks assigned to the active requester, including their own personal reminders.
Filter archived, inaccessible and suppressed outreach before projection.
A private forced download uses Google/App Check, no-store, UTC due instants,
stable opaque UIDs, revision sequence and generic titles. Bound the indexed
window to 30 days and at most 100 candidates. Use no subscriber credential,
external calls, writes or scheduling for a download.

Only event counts are exported in telemetry. Never export names, task titles,
IDs or comments. The downloaded file is a snapshot. A client controls imports
and alerts. Live subscriptions stay under [#273](https://github.com/theharithsa/SalesDrone/issues/273)
until privacy and provider checks pass.

## Subscription safety

Use the fixed origin for the runtime environment. Production stays paused.
Recheck the Log Router and successful and rejected
probe markers in every sink and Dynatrace before setting the operational
privacy flag. See [the runbook](../../docs/observability.md#calendar-link-verification).
A URL is a credential. Never include one in a screenshot, receipt, test log
or issue. Link management uses the member route and atomic version checks.
Feed reads validate a double hash and repeat all task checks before 304.
Keep the download independent. Verify revocation in every client.

Show month captions only from the already loaded day groups. Keep the task count accessible and mask titles. Offer the reminder shortcut only with task write access.

## Verify and deliver

Use [calendar.test.js](../../functions/test/calendar.test.js) and real Auth/
Firestore tests in [emulator.integration.js](../../functions/test/emulator.integration.js).
Check event serialization, scope, timing, completion, empty downloads and
request limits. Confirm synthetic import samples in Google Calendar, Apple
Calendar and Outlook. Record measured reads and browser evidence in the
[applicable release plan](../../releases/) and follow
[release readiness](../salesdrone-release-readiness/SKILL.md) and [FinOps](../salesdrone-finops/SKILL.md).

## Subscription lifecycle and handoff

[Link management](../../functions/src/calendar-subscription.js) takes create,
rotate or revoke with the current version and a UUID idempotency key. The
[dialog](../../apps/web/src/features/CalendarSubscription.tsx) holds the URL
in memory for a single copy. If the response is lost, read status and replace
the link. A retry cannot recover a secret. Revocation remains available
when paused. [Ingress](../../services/ingress/src/gateway.js) owns the public
GET and HEAD transport, separate from authenticated OpenAPI operations.
It strips the credential before forwarding. Never put a real link in diagnostics.

Run `node scripts/calendar-log-privacy.mjs --probe` and check the matching
Dynatrace window separately. Add --production only for the separate
production check. Require INS-219 evidence before activation. Run `npm run qa -- release` and
`node scripts/check-calendar-browser.mjs "$(git rev-parse origin/pre-prod)"`.
Use the [client checklist](../../docs/CALENDAR-ACCEPTANCE.md) for Google,
Apple and Outlook imports, refresh timing, access loss, rotation, revocation,
iPhone Safari and VoiceOver. Measure [polling reads](../../docs/FINOPS.md#calendar-feed-budget)
even on 304s. Check the [user guide](../../docs/PRODUCT-GUIDE.md) and
[weekly release procedure](../../docs/RELEASE.md). Keep the subscription issues open
when live client evidence is missing. For a download-only release, verify
the production feed route returns 404 and the signed-out snapshot returns 401.
Do not announce subscription availability based on a staging receipt.
