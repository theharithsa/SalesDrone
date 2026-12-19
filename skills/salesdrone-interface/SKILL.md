---
name: salesdrone-interface
description: "Maintain SalesDrone Astryx responsive shell, typography, themes, accessible overlays and synthetic demo adapters. Use for cross-module UI and design work; business logic stays with its owning module."
---

# Interface and Astryx design system

Read [SHARED.md](../SHARED.md), [design system](../../docs/DESIGN-SYSTEM.md) and the
[review evidence](../../docs/ASTRYX-WORKSPACE-REVIEW.md). Keep sign-in and demo visible.

## Responsibility and entry points

- [App.tsx](../../apps/web/src/App.tsx): session shell, navigation, record panes and demo adapters.
- [main.tsx](../../apps/web/src/main.tsx): the Astryx Neutral theme and shared stylesheet entry.
- [material/](../../apps/web/src/material/): role tokens and owned shell, workspace,
  dashboard, settings and login styles. Do not re-import the v1 refresh cascade.
- [UI.tsx](../../apps/web/src/components/UI.tsx): semantic actions, Radix dialogs,
  feedback, avatars and branded names.
- [LeadPage.tsx](../../apps/web/src/components/LeadPage.tsx): full lead workspace
  with an anchored stage dropdown.
- [lead-table.ts](../../apps/web/src/lib/lead-table.ts): presentation order and
  configured labels; import/export mappings and stored field IDs do not change.
- [appearance.ts](../../apps/web/src/lib/appearance.ts), fonts/display-scale helpers:
  personal preferences, guest isolation and account changes.

## Primary API ownership

UI uses the owning modules’ versioned API through lib/api.ts. LeadAvatar uses authorized detail and confirmed saves. Staff photos remain separate.

## Data and invariants

Use the actual authorized scope. Unapproved identities remain synthetic demo only.
Never weaken Google/App Check, membership or scoped file/token access for a preview.
Preserve immutable comments/corrections, reminder privacy, import replay, optimistic
versions and cancellation epochs. No private records or credentials in screenshots.

Anchor desktop account actions beside the rail. Expand in place on phones. Check [focus and lead actions](references/operations.md#local-design-review-and-verification).

Use Astryx Neutral Figtree by default, with saved font choices and monospace phone identifiers. Book mode and personal font/scale choices must preserve accessible touch targets, focus, Escape and independent scrolling. Breakpoints follow content rather than platform detection. Keep synthetic preview transports isolated from production.

For domain controls, also load [leads](../salesdrone-leads/SKILL.md), [tasks](../salesdrone-tasks-reminders/SKILL.md), [workspace settings](../salesdrone-workspace-settings/SKILL.md) or [Book mode](../salesdrone-book-mode/SKILL.md) as applicable. [Product guide](../salesdrone-product-guide/SKILL.md) owns public captures.

Use TableFilter for guided field, operator and value suggestions. Keep drafts local, mask terms, support arrows, Enter and Escape. LeadFilters maps chips to search and scoped API criteria. Phone dialogs restore trigger focus. Align Tasks by panel width.

The workspace uses Astryx Neutral tokens. Import and Email load component CSS on demand. Keep native mapping controls and labelled comment choices with column positions. Popup selects keep one-line labels and bounded pickers. In dialogs use native pickers for Escape and focus, and review opened pickers in a browser.

Transactional emails apply Astryx Neutral spacing and typography with the same
Open Sans and SalesDrone mark as the public docs. Keep email CSS inline and the
settings preview sandboxed. Use a measured phone-width preview and verify actual
inbox fallback separately. Run `npm run review:desktop` then `npm run review:mobile` in isolated Chromium for forms, keyboard dismissal and table alignment.

## Conditional reference

For detailed UI, recovery and integration recipes, read [operations](references/operations.md) when the affected behavior requires it. Follow current source and the shared contract when older examples differ.

## Known gaps

These are tracked follow-ups, not implemented behavior: [#37](https://github.com/theharithsa/SalesDrone/issues/37), [#45](https://github.com/theharithsa/SalesDrone/issues/45), [#46](https://github.com/theharithsa/SalesDrone/issues/46), [#59](https://github.com/theharithsa/SalesDrone/issues/59). Check their current status before changing the contract.

Field-dependent dashboard copy must remain readable with 80-character configured labels at narrow widths and larger display scales. Import conflict messages use local focus links to existing controls; do not silently change column mappings or discard their data.

Modal closed selects use appearance:none so control heights and separate labels remain CSS-controlled, including Country code/custom dropdowns. Keep the shared chevron and native open menu; appearance:auto belongs only to the picker pseudo-element. Check label/value separation in actual synthetic dialogs.

Lead Hygiene and Lead Assistant are capability-gated navigation destinations with responsive private history/results, explicit loading/stale states and source links. Demo is isolated and disables live scans/AI. The shared ResearchPage marks private content for masking. Keep controls usable at narrow widths and protect async component state across identity/mode changes.

Lead Assistant uses the dedicated conversation surface with on-demand history.
Its fixed history sheet divides viewport dimensions by interface-scale; verify both
zoom and short windows. Composer insets account for bottom navigation only inside
the app shell, so standalone synthetic previews do not inherit a phantom nav gap.

Homepage chapters use deep links, contained previews and an actual-size viewer. Keep Appearance frames aligned, both themes and the captioned tour. Startup uses the drone. Book mode adds bound pages and handwriting. Keep external appearance initialization and CSP allowances for fonts, exports, Google/App Check and configured Dynatrace. The API portal CSP stays stricter. Restore uses shared wrapping controls.

ResearchPage uses page-body for the same responsive padding/max-width as other workspace pages. Assistant compound answers render one conversational message, with supporting context in a collapsed native details element and independent result controls beneath it. Preserve visible partial/setup warnings and use returned counts only; no additional model call is required for presentation.

Use WorkspaceTable and TaskRow with aligned semantic columns at phone and desktop widths. Verify sticky identity, sorting, resizing, dialog focus, phone overflow, task completion and rescheduling.

LeadHeaderContext wraps company and masked monospace phone links without changing first-name typography. LeadTaskTab shows shared responsibility and direct Complete task; its card opens existing rescheduling details. Review narrow/large-text/dark layouts and keyboard focus with fictional data.

LeadHeaderContext uses the canonical phone-number utility; mono was undefined in Material styles and inherited the body font. Check computed font-family against mono-font in real browser themes. Main Tasks adds responsibility with shared column geometry and a 1100px panel stacking threshold; preserve link independence, access-gated actions and compact phone layout.

Settings uses a searchable directory with permission-filtered categories, focused pages and draft feedback. WorkspaceNavigation shares the capability-gated sidebar and quick navigation registry. Desktop actions use 24/32px and tables use 37px rows. Phone targets stay 48px. Phones and short rails scroll through Settings and account actions as one surface. Keep safe-area padding and all permitted links in collapsed rail mode.

Use LeadPage for every lead at all breakpoints. Comments is the initial activity tab. LeadCardOrder renders Journey, Details and Activity in saved DOM order with a touch grip and keyboard/button equivalents. Card order is personal on the current browser, and reduced motion disables the animated rearrangement. Card controls share the heading row. Lead loading reserves the page shape and qualification and timeline updates fade briefly with reduced-motion support. Stage and assignee are read-only outside Edit enquiry.

Use [workspace structure](../../docs/DESIGN-SYSTEM.md#workspace-structure) to align headings and contextual controls.

Check Companies on phone and desktop. Keep the name pinned, flag partial counts and verify prefill and exact-company navigation.
