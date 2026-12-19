---
name: salesdrone-workspace-settings
description: "Maintain SalesDrone configurable field definitions/dropdowns, field retirement, personal preferences and sectioned Settings UI. Use for settings changes; member grants, scoring factors and tokens belong to their own skills."
---

# Workspace fields and preferences

Read [the shared operating contract](../SHARED.md) before editing. Paths and commands
are relative to the repository root. Inspect current source rather than assuming
this map is an immutable schema or a standalone microservice.

## Responsibility and entry points

Field and preference changes preserve ownership and validation. [Profile activity](references/operations.md#private-profile-activity) owns private streak reads.

- [functions/src/ai-settings.js](../../functions/src/ai-settings.js)
- [apps/web/src/features/AIPersonalizationSettings.tsx](../../apps/web/src/features/AIPersonalizationSettings.tsx)
- [functions/src/field-options.js](../../functions/src/field-options.js)
- [functions/src/contracts.js](../../functions/src/contracts.js)
- [functions/src/app.js](../../functions/src/app.js)
- [apps/web/src/lib/field-options.ts](../../apps/web/src/lib/field-options.ts)
- [apps/web/src/lib/lead-fields.ts](../../apps/web/src/lib/lead-fields.ts)
- [apps/web/src/features/SettingsPage.tsx](../../apps/web/src/features/SettingsPage.tsx)
- [apps/web/src/features/LeadFieldManager.tsx](../../apps/web/src/features/LeadFieldManager.tsx)
- [apps/web/src/features/FieldOptionsEditor.tsx](../../apps/web/src/features/FieldOptionsEditor.tsx)
- [apps/web/src/components/CustomFieldInputs.tsx](../../apps/web/src/components/CustomFieldInputs.tsx)

## Primary API ownership

- GET /api/v1/lead-data-reset
- POST /api/v1/lead-data-reset/preview
- POST /api/v1/lead-data-reset
- POST /api/v1/lead-data-reset/{id}/resume
- GET /api/v1/workspace-settings
- PATCH /api/v1/workspace-settings
- GET /api/v1/ai-settings
- PATCH /api/v1/ai-settings
- GET /api/v1/me/activity
- PATCH /api/v1/me
- GET /api/v1/field-options
- PATCH /api/v1/field-options

Read the exact request/response/error schemas in [OpenAPI](../../docs/openapi.json)
and the route handler in [app.js](../../functions/src/app.js) when changing an API.

## Data and invariants

workspaces/avinyatech/settings/fields; users/{uid} preferences; persisted lead custom values remain readable after retirement.

- Admin-only workspace field writes use expectedVersion. Personal preferences remain user-owned; capabilities are not inferred from editable preference payloads.
- Preserve protected/essential fields and workflow values. Enforce custom types, required rules, stable cf_ IDs and normalized unique dropdown choices.
- Retiring fields/choices does not erase historical records or block unchanged legacy values. New use of retired options is rejected.
- Built-in display labels can change but keys, stored values, types and validation semantics stay fixed. Validate distinct built-in/custom names; preserve labels when older clients save only choices.
- AI personalization is Google/App Check Admin-only. Blank guidance restores defaults; changes invalidate summary caches and in-flight older generations cannot publish. Prompts are not telemetry.
- Apply the same configured options in forms, calls, imports, filters, journey and demo behavior. Use full “Enquiry” labels and omit serial number UI.
- Settings opens a permission-filtered searchable index. Desktop keeps a category rail; phones open one dedicated section with a back link. Preserve URL section IDs, focus and accessible labels.

Intelligence groups Dashboard insights, Automatic reminders, Lead scoring and Lead research. The directory filters Admin destinations before search. Dashboard preferences support manual/automatic insightMode; omitted mode in older PATCH clients preserves the saved value, and missing records default to manual.

Settings → Reports & lead access owns [workspace-settings.js](../../functions/src/workspace-settings.js) and [WorkspacePolicySettings.tsx](../../apps/web/src/features/WorkspacePolicySettings.tsx). Admin Google/App Check writes require members:write and expectedVersion; active members can read the safe booleans. Feature access defaults are on. Set individual export exceptions in People & access. Existing PATCH callers preserve omitted member switches. No-op saves retain the version. Saving must refresh /me so controls update immediately. Disabling assignedOnly restores configured member scopes, never promotes an assigned member to all. Verify reports-policy.test.js and the emulator integration.

Leads Management groups Feature access, Field definitions, Field order, Lead page header and Choice lists. Header preview uses fictional values and the same renderer as a lead. Save and discard controls handle only the current draft. Preserve legacy section deep links and Admin visibility. The shared settings-sections.json catalog drives navigation and documentation; every changed control needs defaults, scope, permissions and behavior in docs/settings-reference.json. Generate docs:settings and verify docs:check.

## Change and diagnosis

Test current versus retired values, duplicate choices, type changes, essential-field removal, stale versions and optional hidden fields. If a dropdown differs across screens, inspect shared adapters before hardcoding another list. Use permitted sections for desktop links. Check deep links.

## Verification

- [functions/test/custom-fields-and-tasks.test.js](../../functions/test/custom-fields-and-tasks.test.js)
- [tests/lead-fields.test.ts](../../tests/lead-fields.test.ts)
- [functions/test/workbook-and-filters.test.js](../../functions/test/workbook-and-filters.test.js)

Apply the shared verification matrix to the changed behavior; these are the
module-specific regression entry points, not a substitute for integration checks.

## Deployment and handoff

api and Hosting. Coordinate scoring/people/PAT sections with their owner skills rather than duplicating permission logic.

Use [the release skill](../salesdrone-release/SKILL.md) for authorized publication.
Adjacent owners:

- [salesdrone-imports](../salesdrone-imports/SKILL.md)
- [salesdrone-leads](../salesdrone-leads/SKILL.md)
- [salesdrone-lead-scoring](../salesdrone-lead-scoring/SKILL.md)
- [salesdrone-people-permissions](../salesdrone-people-permissions/SKILL.md)
- [salesdrone-api-integrations](../salesdrone-api-integrations/SKILL.md)

Every saved net configuration change now carries auditEvents.settingsChanges and atomic settings.audit.committed outbox evidence through settings-audit.js, including /me preferences. Audit keys and hashed targets only, no values; default normalization avoids false changes on first saves. No-op/replayed/denied operations emit no change event. Preserve before-write snapshots, rollback, 40-key chunks and current self/Admin authorization. [Book mode](../salesdrone-book-mode/SKILL.md) owns reading typography; this skill retains primary /me ownership. See [audit guide](../../docs/SETTINGS-AUDIT.md).

Font style and accent palette are personal. They default to Standard and Ocean and preserve omitted values from older clients. Keep Book/branding exceptions and committed key-only audit behavior; see [font operations](references/operations.md).

## Conditional reference

For detailed UI, recovery and integration recipes, read [operations](references/operations.md) when the affected behavior requires it. Follow current source and the shared contract when older examples differ.

These are tracked follow-ups, not implemented behavior: [#16](https://github.com/theharithsa/SalesDrone/issues/16), [#18](https://github.com/theharithsa/SalesDrone/issues/18). Check their current status before changing the contract.

Cleanup blocks use fixed 503 LEAD_DATA_RESET copy and Retry-After:60; preserve the lock and provider-error privacy. See operations for import/schema and recovery checks.

Lead research: [settings contract](references/research.md).

Field order and Lead page header are separate Admin controls on the versioned field-options PATCH. Order mixes built-in and custom fields. The header keeps its own order of six visible fields. Remove retired IDs. Audit only static control keys.

Align About cards to the section width. Limit the story text and illustration within the card.

Replace one choice per save. Stable keys resolve active and archived records via settings/fields.choiceRefs. Preserve multi-select arrays.
