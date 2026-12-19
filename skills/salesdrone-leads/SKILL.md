---
name: salesdrone-leads
description: "Maintain SalesDrone enquiry capture, editing, filtering, deduplication, assignment, suppression and archive behavior. Use for lead data changes; conversations, imports and journey history have separate skills."
---

# Lead service

Read [the shared contract](../SHARED.md) first. Open the photo editor from the portrait. Keep the confirmed picture until a scoped save completes.

Stage edits share versioned PATCH and journey history. Header dates use day, month, year. Preserve untouched custom field values when editing a lead after an Admin changes a field type.

## Responsibility and entry points

Form or scoped API → field and contact validation → member/lead policy → atomic lead/dedupe/discussion/journey/outbox write → scoped table and full lead-page refresh.

- [functions/src/leads.js](../../functions/src/leads.js)
- [functions/src/lead-filters.js](../../functions/src/lead-filters.js)
- [functions/src/app.js](../../functions/src/app.js)
- [functions/src/contracts.js](../../functions/src/contracts.js)
- [apps/web/src/components/WorksheetLeads.tsx](../../apps/web/src/components/WorksheetLeads.tsx)
- [apps/web/src/components/LeadFilters.tsx](../../apps/web/src/components/LeadFilters.tsx)
- [apps/web/src/components/Forms.tsx](../../apps/web/src/components/Forms.tsx)

## Primary API ownership

- GET /api/v1/companies

- GET /api/v1/leads
- GET /api/v1/archived-leads
- POST /api/v1/leads/export
- POST /api/v1/leads
- POST /api/v1/leads/batch/preview
- POST /api/v1/leads/batch
- GET /api/v1/leads/{id}
- PATCH /api/v1/leads/{id}
- POST /api/v1/leads/{id}/archive
- POST /api/v1/leads/{id}/restore
- PATCH /api/v1/leads/{id}/assignment

Read the exact request/response/error schemas in [OpenAPI](../../docs/openapi.json)
and the route handler in [app.js](../../functions/src/app.js) when changing an API.

## Data and invariants

leads, dedupeKeys, requests, leadTransitions, activities, tasks, reminderDeliveries, auditEvents; creation and assignment can enqueue recipient notifications.

- Lead choices resolve centrally. Preserve raw contact input, phone-first import review, existing legacy contacts and explicit duplicate overrides. Manual creation needs phone and date. Name is optional.
- Keep stage, call outcome, legacy status and disposition distinct. Archive retains records; the scoped Settings archive browser is read-only and restore is not implemented (#4).
- Use expectedVersion, reauthorize idempotent replays, and preserve contact-key ownership. Admins with assignment permission may assign new leads to an eligible member.
- Do-not-contact and needsReview suppress outreach, while administrative tasks can remain. Assignment changes invalidate old inference and delivery eligibility. Archive and reassignment currently cancel all pending tasks; outreach-only behavior is an unresolved policy (#15/#21).
- Map LeadFilters chips to server filters with validated custom fields and matching demo semantics. Preserve bounded scans and cursor bindings; do not fetch the whole workspace to filter in the browser.

Archive writes one actor/time-attributed “Lead archived” activity in the same transaction. Repeating an already-archived transition creates no second timeline entry.

## Filtered Excel reports

[lead-reports.js](../../functions/src/lead-reports.js) projects selected available columns; [LeadReportExport.tsx](../../apps/web/src/features/LeadReportExport.tsx) follows signed report pages and [report-workbook.ts](../../apps/web/src/features/report-workbook.ts) builds XLSX in a worker. The report uses every applied lead filter, not just loaded rows. Preserve column order/renamed labels, phone strings, plain string cells for formula-like content and the filter-context sheet. Opt-in API comments become numbered cells on each lead row, oldest first. Export recorded notes linked to scoped lead rows; do not include call history or task comments.

Require enabled workspace exports and leads:read; PATs need the separate leads:export scope. Recheck current access and settings per page, bind cursors to filters/columns/config/policy and audit counts only. Sparse pages can be empty with nextCursor; continue to null. Cancel rather than silently truncate beyond 10,000 matching rows or 1,000 scan pages. Do not promise a transactional snapshot across pages. Test with reports-policy.test.js and report-workbook.test.ts.

## Change and diagnosis

Inspect DUPLICATE/STALE_VERSION/NOT_FOUND outcomes, current field definitions and effective filters. Test owner and another member, archived/suppressed/incomplete records, compound filters and cursor reuse across changed filters. Check editor dismissal, card order and scoped column reset.

## Verification

- [functions/test/app.test.js](../../functions/test/app.test.js)
- [functions/test/workbook-and-filters.test.js](../../functions/test/workbook-and-filters.test.js)
- [functions/test/custom-fields-and-tasks.test.js](../../functions/test/custom-fields-and-tasks.test.js)
- [tests/import-mapping.test.ts](../../tests/import-mapping.test.ts)

Apply the shared verification matrix to the changed behavior; these are the
module-specific regression entry points, not a substitute for integration checks.

## Deployment and handoff

api and Hosting; reminders/analyzeNotes/leadIntelligence if shared eligibility changes. New query combinations require compatible indexes READY before dependent queries publish.

Use [the release skill](../salesdrone-release/SKILL.md) for authorized publication.
Adjacent owners:

- [salesdrone-workspace-settings](../salesdrone-workspace-settings/SKILL.md)
- [salesdrone-conversations](../salesdrone-conversations/SKILL.md)
- [salesdrone-lead-journey](../salesdrone-lead-journey/SKILL.md)
- [salesdrone-imports](../salesdrone-imports/SKILL.md)
- [salesdrone-notifications](../salesdrone-notifications/SKILL.md)

## Conditional reference

See [operations](references/operations.md) for UI and recovery. Current source governs.

## Known gaps

These are tracked follow-ups, not implemented behavior: [#24](https://github.com/theharithsa/SalesDrone/issues/24), [#35](https://github.com/theharithsa/SalesDrone/issues/35), [#37](https://github.com/theharithsa/SalesDrone/issues/37), [#54](https://github.com/theharithsa/SalesDrone/issues/54), [#55](https://github.com/theharithsa/SalesDrone/issues/55). Check their current status before changing the contract.

When PATCH retains an existing normalized contact key, allow other existing owners from separate imports; only newly acquired keys need duplicate rejection. Preserve every other owner in atomic dedupe rewrites, expectedVersion, scope and stage history. Cover shared stage edits, stale saves, rejected new duplicates and releasing one shared owner in API/Firestore tests.

Archive/restore uses current leads:edit scope and expectedVersion. Restore retains suppression, assignment, stage and shared contact owners, repairs missing self references and rejects newly acquired conflicts. Record one restore activity and committed restored lifecycle event; never reschedule cancelled outreach. DUPLICATE_ARCHIVED is disclosed only when every matching source is accessible and archived. Test app.test.js, archived-leads.test.js and emulator.integration.js.

LeadHeaderContext groups label-free values with masked monospace dial links. Keep accessible field names. Lead editors can complete shared tasks and see responsibility; private reminders stay private. Regress links, task versions and access.

Number sorted rows locally. Restore by lead ID within the current query only. Recheck sparse refresh budgets.

Use the [navigation and search reference](references/operations.md) for lead filters, scoped cursors and the default All timeline.

Companies groups accessible active leads by trimmed, case-insensitive company key. Keep prefix indexes and scoped cursors. Merge summary pages by key, counting visible leads and pending linked work. Test split totals, privacy and navigation. Visible empty lead fields render N/A without storing that string. Retain real zero and false values.

Render multi-select arrays as a readable list and evaluate column filters against individual choices. Existing access checks and bounded reads apply. Editing an optional multi-select can clear it.

Avatar edits preserve score evidence and recheck access on replay. Verify retry, reopen and reset on Android per the [contract](../../docs/LEAD-AVATARS.md).
