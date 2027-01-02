# SalesDrone by AvinyaTech

SalesDrone is a responsive sales workspace for leads, follow-ups, team activity,
and scoped AI assistance. It uses Astryx Neutral and includes personal appearance
options such as Book mode. Screenshots use fictional demo data.

[![Verify, deploy and observe](https://github.com/theharithsa/SalesDrone/actions/workflows/deploy.yml/badge.svg?branch=main)](https://github.com/theharithsa/SalesDrone/actions/workflows/deploy.yml)
[![Latest release](https://img.shields.io/github/v/release/theharithsa/SalesDrone?color=0756a5)](https://github.com/theharithsa/SalesDrone/releases/latest)
[![MIT licence](https://img.shields.io/github/license/theharithsa/SalesDrone?color=0756a5)](LICENSE)
[![SalesDrone MCP](https://img.shields.io/badge/MCP-read--only-6750A4)](https://github.com/theharithsa/salesdrone-mcp)
[![Documentation](https://img.shields.io/badge/docs-GitHub%20Pages-0756a5)](https://theharithsa.github.io/SalesDrone/)
[![OpenAPI 3.1](https://img.shields.io/badge/OpenAPI-3.1-0756a5)](https://sales-drone-avinya.firebaseapp.com/api/docs)

[![Firebase](https://img.shields.io/badge/Firebase-Hosting_%C2%B7_Firestore_%C2%B7_Functions-0756a5?logo=firebase&logoColor=FFCA28)](https://firebase.google.com/)
[![React 19](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Node.js 22](https://img.shields.io/badge/Node.js-22-43853d?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Gemini](https://img.shields.io/badge/AI-Gemini-0756a5?logo=googlegemini&logoColor=white)](https://ai.google.dev/)

**Part of Avinya Enterprises · MIT**

[Open SalesDrone](https://salesdrone.in/) · [Live version](https://salesdrone.in/version.json) · [Product handbook](https://theharithsa.github.io/SalesDrone/product.html) · [Settings](https://theharithsa.github.io/SalesDrone/settings.html) · [Technical guide](https://theharithsa.github.io/SalesDrone/#engineering) · [Roadmap](https://theharithsa.github.io/SalesDrone/roadmap.html) · [Release notes](https://theharithsa.github.io/SalesDrone/releases.html)

The public site includes the illustrated SDLC, searchable release notes, and the
product and Settings guides. The [pre-production workspace](https://sales-drone-avinya-preprod.web.app/)
serves approved testers with synthetic data. Use [live app metadata](https://salesdrone.in/version.json)
and [pre-production metadata](https://sales-drone-avinya-preprod.web.app/version.json)
to identify the builds in each environment.

Select your sidebar profile to open **My profile**, **Appearance**, **Settings** or **Sign out**. On phones, open **More** and tap your profile. Close the sheet to return to the same place in the drawer.

In **Leads**, use **Columns** to arrange fields. Return from a lead to reopen the table at the highlighted row. **Edit lead** groups assignment with the sales stage and keeps contact restrictions and archiving at the end of the form.

![The dashboard shows lead counts grouped by the selected field. Synthetic demo data only.](site/assets/screenshots/dashboard-demo.jpg)

## Security maintenance

Download .ics saves a one-time copy of upcoming tasks. Download a fresh copy after schedule changes. Production subscriptions are paused. See the [Calendar checklist](docs/CALENDAR-ACCEPTANCE.md) for provider coverage and release requirements.

## Why SalesDrone

For a small business, the hard part is often keeping track of the conversation behind each spreadsheet row. SalesDrone helps founders, SDRs and small teams carry that context from the first enquiry to the next follow-up. AI provides a starting point for reminders and priorities; people stay in control of the relationship.

![A character stitches enquiry, conversation and next-step cards into a spreadsheet row.](assets/salesdrone-guide-illustrations/04-the-story-behind-each-row.png)

We currently use SalesDrone internally and shape it around everyday work. More modules are planned as that experience grows. Read [our story and mission](https://sales-drone-avinya.firebaseapp.com/settings?section=about) in Settings → About SalesDrone; the demo includes it too.

## From enquiry to follow-through

Import the first Excel worksheet or CSV, map the fields, and select several discussion columns to become separate timeline comments; historical discussion dates remain unknown rather than being invented. New enquiries then arrive through the form. Search and combine column filters, edit a lead, record a call, and review comments, calls, lead tasks and reminders together in the default All timeline.

Click the picture or initials next to a lead’s name to upload a photo or choose an icon. Under **Settings → Personal → Appearance & time**, turn off **Illustrated lead avatars** to see initials for leads without photos. [Desktop picker](site/assets/screenshots/lead-avatar-picker-desktop.jpg) · [Mobile picker](site/assets/screenshots/lead-avatar-picker-mobile.jpg)

A lead’s journey highlights its current stage and lists recorded stage changes. The dashboard groups current lead counts by your chosen field. Its headings and descriptions follow that field’s configured label; selecting a group opens matching leads. Recorded stage changes remain in the lead journey.

![Fictional lead journey with its current stage highlighted.](site/assets/screenshots/journey-demo.jpg?sha=b0ac59a1ad45)

Gemini analyzes new call comments and lead notes for actionable follow-ups. Eligible reminders become tasks with visible dates and Edit/Undo; ambiguous instructions request clarification. Manual reminders, task editing, deletion, snoozing and completion remain available. On-demand dashboard AI summaries and configurable evidence-based scores help prioritize outreach; scores do not independently verify credit, licensing or distance claims.

Admins with assignment access can choose an eligible teammate while creating a lead. The form defaults to assigning the lead to its creator. In **Edit lead**, change **Assigned to** beside the sales stage and choose **Save changes** once. Contact restrictions and archiving are at the end of the editor.

The notification bell opens an overlay without losing your place. Assignment and reminder notifications support read/unread state and browser push. Delivery still depends on browser permission, a registered device and platform support.

![Notifications stay over the current lead page. Synthetic demo data only.](site/assets/screenshots/notifications-demo.jpg)

<details>
<summary>Mobile lead view</summary>

<img src="site/assets/screenshots/mobile-demo.jpg?sha=c5584d620424" alt="A fictional lead’s journey on mobile" width="320">

</details>

## Access and configuration

Google sign-in establishes identity; server-side membership and capabilities determine access. Unapproved users see an isolated synthetic demo, never live leads. Administrators manage people and permissions, field definitions and built-in names, dropdown options, dashboard AI instructions, scoring factors and workspace preferences in Settings. Protected bootstrap administrators are defined in server configuration.

The repository contains application code and reviewed synthetic screenshots. It contains no imported customer workbook, production lead export, private credentials or production screenshots. Public Firebase browser configuration is an identifier, not an authorization boundary. Firestore client access is denied; the authenticated API enforces permissions and lead scope.

## Run locally

Use Node **24.15.0 or later in the Node 24 series**, npm, and Java **21** for the Firestore emulator. The deployed backend runs Node 22.

```sh
npm ci
npm test
npm run check
npm run build
npm run dev
```

Select **Explore the demo** to preview without production credentials. For the local backend:

1. Copy `functions/.env.example` to `functions/.env.local`.
2. Run `npm run emulators` against **demo-salesdrone**.
3. Copy `apps/web/.env.example` to `apps/web/.env.local`, set `VITE_USE_EMULATORS=true`, and run `npm run dev`.
4. Use the Auth emulator’s simulated Google sign-in. Never point disposable test fixtures at production.

An unavailable live API produces an error; it does not silently replace a live workspace with demo data.

## API integrations

[Open the Swagger API portal](https://sales-drone-avinya.firebaseapp.com/api/docs) for all supported read, create, update and delete operations. Admins can generate expiring, scoped **Personal Access Tokens** in **Settings → Developer settings**. Tokens are shown once, stored as hashes and revocable. They inherit current owner permissions and cannot administer people, security settings or other tokens.

![Self-hosted Swagger portal showing GET, POST, PATCH and DELETE task APIs; no credentials or customer records.](site/assets/screenshots/api-portal-demo.jpg)

See the [API integration guide](docs/API.md) for scopes, CRUD examples, pagination, concurrency, errors and rotation. The portal is self-hosted on Firebase with no analytics or third-party JavaScript.

## Stack and technical documentation

| Layer               | Technology                                                                                    |
| ------------------- | --------------------------------------------------------------------------------------------- |
| Interface           | React 19, TypeScript, Vite, Radix Dialog, Lucide icons, custom SVG charts, responsive CSS     |
| Identity and access | Firebase Google Authentication, App Check, server-enforced capabilities                       |
| API and data        | Node.js 22 Cloud Functions, versioned HTTP API, Firestore transactions and indexes            |
| Follow-ups          | Gemini, durable note analysis, scheduled reminder workers, Firebase Cloud Messaging           |
| Monitoring          | Dynatrace browser RUM, OpenTelemetry traces/logs/metrics, transactional BizEvent outbox       |
| Delivery            | GitHub Actions, Google Workload Identity Federation, Firebase Hosting/Functions, GitHub Pages |

- [Technical architecture and data flow](docs/TECHNICAL.md)
- [Module skills for future agents](skills/README.md) — 25 service playbooks with code, API, test and deployment boundaries
- [Swagger portal](https://sales-drone-avinya.firebaseapp.com/api/docs) and [API integration guide](docs/API.md)
- [Versioned OpenAPI contract](docs/openapi.json)
- [Automatic reminders](docs/AUTOMATIC-REMINDERS.md) and [intelligence/scoring](docs/INTELLIGENCE.md)
- [Workbook mapping](docs/WORKBOOK-ALIGNMENT.md)
- [Observability contract and verification limits](docs/observability.md)
- [Release process, deployment and rollback](docs/RELEASE.md)
- [Security policy](SECURITY.md), [contributor/agent instructions](AGENTS.md), [third-party notices](THIRD-PARTY-NOTICES.md)

The automated checks cover domain policy, scoped access, imports, reminders, stage history and telemetry resilience, including independent decoding of actual OTLP protobuf. Firestore/Auth emulator integration exercises real queries and transactions. See the workflow for the exact checks and release evidence. An accepted monitoring request does not prove tenant searchability or native RUM-to-trace navigation.

## Releases

SalesDrone adopts selected delivery practices from the [App Launchpad template](https://github.com/theharithsa/app-launchpad-template). The [v1.14.0 adoption audit](docs/APP-LAUNCHPAD-AUDIT.md) records the audit baseline and the remaining gaps.

Feature PRs are checked in `pre-prod`. Promote the verified source through a PR
to `main`. Actions verifies and deploys production, checks the published revision,
publishes the curated docs, and reports outcomes to Dynatrace. Review the README,
[changelog](CHANGELOG.md), [security policy](SECURITY.md) and affected guides in
the release PR. Follow the [SDLC guide](https://theharithsa.github.io/SalesDrone/sdlc.html)
and [release runbook](docs/RELEASE.md).

## Licence and illustrations

Application code is released under the [MIT licence](LICENSE), copyright Avinya Enterprises. Brand names and logos remain their owners’ marks. Font and dependency licences are documented in [third-party notices](THIRD-PARTY-NOTICES.md).

The About story, README and public guide include original generated illustrations made using the [Ian Xiaohei illustration workflow](https://github.com/tojileon/ian-xiaohei-illustrations-en). Their [review manifest](assets/salesdrone-guide-illustrations/QA.md) accompanies the source images. Product screenshots use synthetic demo data; the API portal image shows only public schemas.

Filtered Excel reports are available directly in Leads, with a column picker and the same applied filters across all matching pages. Admins control report availability and non-admin assigned-only access under Settings → Reports & lead access. See [report behavior and limits](docs/REPORTS.md).

Read the [complete settings guide](docs/SETTINGS.md) or its [published version](https://theharithsa.github.io/SalesDrone/settings.html) for every control, default, permission and environment boundary. Agent routing: [skill-tree.json](skill-tree.json) / [skill-tree.md](skill-tree.md). Every feature release follows the [completion and deployment checks](skills/salesdrone-release-readiness/SKILL.md).

The [lead overlay](docs/LEAD-BLADE.md) can be resized on desktop without changing the table. Open full lead page for All, Comments, Calls, Tasks, Files and Review tabs at a bookmarkable URL. Wider journeys run horizontally; stage/assignment stay at the top. Keyboard resizing, aligned fluid navigation and reduced-motion preferences are supported.

## Product handbook

Read the [complete product handbook](https://theharithsa.github.io/SalesDrone/product.html) for module workflows, permissions, troubleshooting and FAQs. The [full settings reference](https://theharithsa.github.io/SalesDrone/settings.html) explains every control. Documentation is also linked above Settings in the app.

![The default All timeline with a fictional call, comment, reminder and task](site/assets/screenshots/lead-workspace-demo.jpg?sha=17b5395d33f1)

The v1.6.1 maintenance improved inline comment entry and UI recovery without changing the displayed version, as requested. The original tag is preserved; deployments remain distinguishable by commit and Actions run. See [UI stability review](docs/UI-STABILITY.md).

The full lead page opens in **All** to show the combined timeline. Shared lead tasks and their responsible members appear in **Tasks**; personal reminders remain private. **Comments** shows notes and imported discussions; **Calls** shows only logged calls. Filtered views still offer Earlier activity for unloaded history.

**v1.6.2** standardized Dynatrace CloudEvents delivery and added a sunrise/sunset theme control. [Book mode is available in v1.6.3](docs/BOOK-MODE-PLAN.md). See the [BizEvents catalog and troubleshooting guide](docs/BUSINESS-EVENTS.md).

## Read in Book mode

Open **Settings → Appearance & time**, enable **Book mode**, and save. The workspace uses bound paper pages, section tabs and handwriting. Scroll or swipe on the Leads index to turn one page at a time, or use Previous and Next. Open a lead to continue in the same book. Accent palettes and interface fonts are personal to your account.

![Book mode lead workspace with fictional data and warm paper colours.](site/assets/screenshots/book-mode-light.jpg?sha=5e9d688e5d01)

[Book mode dashboard](site/assets/screenshots/book-dashboard-demo.jpg) · [Lead detail](site/assets/screenshots/book-lead-detail-demo.jpg) · [Mobile enquiry form](site/assets/screenshots/book-form-mobile-demo.jpg)

Saved settings now have a [durable audit trail](docs/SETTINGS-AUDIT.md) with safe Dynatrace event/log delivery. Agent guidance: [Book mode skill](skills/salesdrone-book-mode/SKILL.md).

Layouts and typography across phones, tablets, laptops and desktops follow the [SalesDrone design principles](docs/DESIGN-SYSTEM.md), using Astryx Neutral while retaining personal font and Book mode preferences. Open Filters for advanced search options; select the current stage to update it from the Leads table or a phone card. Opening a lead on a phone goes straight to its full page. Shared [Wondel Design & UX skills](skills/WONDEL-SOURCE.md) are available through `.agents/skills`.

**Sl. No.** shows each lead’s position in the current table. Open a lead and use **Back to leads** or browser Back to return to the highlighted row in the same tab.

![Mobile lead list with synthetic data and compact filters.](site/assets/screenshots/mobile-leads-table-demo.jpg)

## Reviewed across screen sizes

[Workspace feedback](docs/DESIGN-SYSTEM.md#workspace-feedback) keeps the comment editor steady while you type, preserves a draft on failure and highlights the saved entry. Phone task confirmations open at the bottom. System reduced motion keeps the same actions and status messages.

Workspace type roles use 16px body text, compact table labels and content-width forms while preserving personal font choices. The [v2.0 review](docs/MATERIAL-3-REVIEW.md) records measured layouts from 360 to 1920px, real infinite-scroll behavior, form checks and browser-only verification limits.

![Desktop lead table with synthetic data and editing available inside opened lead details.](site/assets/screenshots/workspace-leads-demo.jpg)

[Tablet workspace](site/assets/screenshots/tablet-demo.jpg) · [Login](site/assets/screenshots/login-demo.jpg) · [Import field setup](site/assets/screenshots/import-fields-demo.jpg) · [Status destination](site/assets/screenshots/status-mapping-demo.jpg) · [Personal dashboard grouping](site/assets/screenshots/dashboard-fields-demo.jpg)

The v1.6.7 maintenance updates align wrapped customer names, remove duplicate lead actions/contact summaries, and make Set a reminder a regular sidebar menu item. Desktop spacing is now more compact: the synthetic 1280px review shows 8 data columns instead of 5. Open a lead to edit; the list has no Actions column. The original release tag is retained; the deployment commit and workflow identify the maintenance build.

## Choose your reading style

Open Settings → Appearance & time to preview and save Standard, Inter, Source Sans 3 or Lora. The choice is personal; Book mode keeps its own handwriting. Activity cards now use a clearer, more compact type hierarchy. Fonts are self-hosted, with licences retained. See the [font and activity guide](docs/FONT-CHOICES.md).

![Compact activity cards with fictional notes and calls.](site/assets/screenshots/activity-demo.jpg?sha=96e3778d5b3c)

## Repeatable testing

The [testing guide](docs/TESTING.md) and [module case catalog](qa/test-cases.json) cover 25 modules. Run `npm run qa -- quick` for local checks or `npm run qa -- release` with Java 21 for the emulator and build gates. The [testing skill](skills/salesdrone-testing/SKILL.md) gives future agents browser recipes, privacy rules and an evidence handoff. CLI success is separate from visual and production verification.

Personal desktop display zoom lives in Settings → Appearance & time. The compact lead header keeps identity, score, stage and assignment together; rings distinguish a known zero from missing evidence.

![Compact lead identity, score, stage and assignment. Fictional demo only.](site/assets/screenshots/journey-demo.jpg?sha=b0ac59a1ad45)

### Compare leads and follow-ups

On desktop, select **Settings** in the sidebar, or open a lead and use **Edit lead** to make changes alongside the record. In **Tasks**, choose a status and search the loaded tasks by title, lead or responsible person.

Choose visible fields, reorder columns and resize them in Leads, Companies and Tasks. On a phone, swipe across the table while keeping the first column visible. For Settings on a phone, open **More** and tap [your profile](site/assets/screenshots/mobile-account-demo.jpg). Back returns to navigation. Close returns to the page. The [envelope in an eligible lead’s header](site/assets/screenshots/mobile-lead-actions-demo.jpg) opens the email composer. Lead photos and categorized documents live under Files. See [file access](docs/ATTACHMENTS.md) and the [product handbook](docs/PRODUCT-GUIDE.md).

Type in the Leads filter bar to search records and comments. Pick **Sales stage → Equals → Working**, add another condition if needed and choose **Apply**. On phones, open the funnel beside the title. [Desktop example](site/assets/screenshots/workspace-filters-demo.jpg) · [Phone example](site/assets/screenshots/mobile-filters-demo.jpg)

![SalesDrone lead table with fictional customers](site/assets/screenshots/workspace-leads-demo.jpg)

![Arrange and show columns on a phone](site/assets/screenshots/mobile-columns-demo.jpg)

### Clearer tasks and observable releases

The main Tasks page includes accessible shared lead work, linked lead names and the responsible member. Lead editors can complete or reschedule; personal reminders remain private. Tasks use compact phone controls and one menu for secondary actions. CI records actual
check/testcase results separately from server-committed business events; see the
[Observability agent](skills/salesdrone-observability/SKILL.md) and [release procedure](docs/RELEASE.md).

![Task collection with fictional reminders](site/assets/screenshots/workspace-tasks-demo.jpg)

Open **Calendar** next to Tasks for Day, Week, Month and Agenda views. The
timeline uses your workspace access and profile timezone. **Download .ics**
exports your own pending assignments and reminders due in the next 30 days.
The file uses generic event titles. Download a fresh copy after a schedule change.

Under **Settings → Profile**, select a date in the 13-week activity grid to
see how many calls you logged and shared tasks you completed. Only you can
see your streak. Tracking starts when the update reaches your workspace.

![Calendar Day view on a phone with fictional data](site/assets/screenshots/calendar-day-mobile-demo.jpg)

## Archives and lead-data management

Settings now includes a scoped Archives view. Admins can review a workspace-wide lead-data reset with typed confirmation and resumable cleanup, retaining users, permissions and configuration. Publication follows the PR verification and deployment gates; using the destructive reset requires a separate explicit Admin confirmation in Settings. See [scope and recovery](docs/LEAD-DATA-MANAGEMENT.md).

![Read-only Archives Settings with fictional records](site/assets/screenshots/archives-demo.jpg)

![Unconfirmed lead-data reset review with synthetic counts; no deletion](site/assets/screenshots/lead-data-reset-demo.jpg)

The initial workspace loading screen centers its spinner and status text on phones.

<img src="site/assets/screenshots/startup-mobile-demo.jpg" alt="Centered workspace loading state; synthetic preview only" width="320">


### Manage your enquiry fields

Settings uses separate field names and supporting text, with delete and restore
icons. Keep name, enquiry date and one contact method; removed fields retain their
saved values.

<img src="site/assets/screenshots/field-manager-mobile-demo.jpg" alt="Fictional mobile Lead fields settings with layout shortcuts" width="390">

### Aligned phone lead controls and chart axes

Stage and assignment stack on compact lead surfaces. Outreach tick labels share the chart gridline positions.

<img src="site/assets/screenshots/lead-header-mobile-demo.jpg?sha=b3a03a958884" alt="Fictional lead with a tappable phone number and inline stage picker" width="412">

## Companies and daily Excel updates

Open **Companies** to find an organization and see the active leads you can access. Check the latest call, contact, owner and pending shared tasks. Use **Load more leads** to finish counts marked ≥. **Add lead** fills in the company name. Empty lead values display as **N/A**.

For a daily update, use **Leads → Export Excel**, edit the **Leads** sheet, then upload it under **Import enquiries**. Keep each exported ID and version with its row. The preview shows the resulting sales stage and flags changes made after export. See the [workbook instructions](docs/IMPORTS.md#update-leads-from-an-excel-export).

## Collaborative imports (2.3)

The Import enquiries page uses Astryx for its upload, mapping, review and history controls. Its row preview scrolls within the table on narrow screens.

Collaborative import review supports history, visible duplicate matches and linked workbook updates preserving team edits. Admins can grant member import access and explicitly delete retained details. See [Imports](docs/IMPORTS.md).

Product accepts multiple choices and keeps each lead’s previous selection. Admins can use **Settings → Leads Management → Field definitions → Edit Product → Rename a saved choice** to change the shared label on active and archived leads while keeping their stored selections. See the [mobile form preview](site/assets/screenshots/lead-product-multi-select-mobile-demo.jpg) and [Excel round-trip guide](docs/IMPORTS.md#update-leads-from-an-excel-export).

Column filters include an indexed **Exact match** option for enquiry source, sales stage and custom dropdowns. It compares the saved case, spacing and Unicode literally; existing **Equals** retains tolerant matching. See the [product handbook](docs/PRODUCT-GUIDE.md#leads).

[Reviewed mobile filter example](site/assets/screenshots/lead-filters-mobile-demo.jpg) (fictional demo data).

Review the [available import destinations](site/assets/screenshots/status-mapping-options-demo.jpg) and [mapped-column conflict](site/assets/screenshots/status-mapping-demo.jpg) with fictional data.

Reviewed synthetic fixes: [Sales Stage dashboard](site/assets/screenshots/dashboard-stage-demo.jpg), [filled enquiry dropdowns](site/assets/screenshots/lead-form-selects-demo.jpg), and the [focused review and limits](docs/STAGE-EDIT-2.5.3-REVIEW.md).

## Lead Hygiene and Lead Assistant

Review shared contacts and incomplete enquiries in Lead Hygiene. Ask lead-only questions in Lead Assistant: counts scan your accessible records, while note insights retrieve bounded cited evidence. Admins configure outcome meanings and opt in to indexing in Settings → AvinyaIntelligence → Lead research; members need explicit scoped grants. Both are read-only for leads. Reports and private chats remain until deletion; stale data is hidden. See [the feature contract](docs/LEAD-RESEARCH-CONTRACT.md).

![Synthetic Lead Hygiene report](site/assets/screenshots/hygiene-demo.jpg)

![Synthetic Lead Assistant evidence and citations](site/assets/screenshots/assistant-demo.jpg)

Admins can use **Team** for current lead workload, recorded comments/calls, task progress and member activity linked to leads. Named **Assigned to** filters narrow Leads and matching exports. The compact grouped Astryx sidebar supports additional modules while preserving phone targets. See the [Team contract](docs/TEAM.md) and [product handbook](docs/PRODUCT-GUIDE.md#team-insights).

![Admin Team overview — fictional demo data](site/assets/screenshots/team-demo.jpg?sha=2bc1a7dab8c1)

## Read SalesDrone through MCP

Use [`@theharithsa/salesdrone-mcp`](https://github.com/theharithsa/salesdrone-mcp) in a local stdio MCP client to read leads, recorded calls/comments, tasks, dashboards, Team and a minimal people directory through the same scoped API. No write tools or cloud/database credentials are included. [Standalone repository, screenshots, setup and observability](https://github.com/theharithsa/salesdrone-mcp#readme). MCP source, tests, CI and npm releases are maintained there; this repository owns the HTTP API and its policy.

## Email updates and task digests

Lead, shared-task and release emails and both scheduled task digests are on for
eligible members by default. Members can turn each off under Settings → Personal
→ Email preferences. Existing choices stay in effect. Admins set workspace controls,
preview templates and check delivery under Settings → Workspace → Email
notifications. Email Beta gives authorized members an inbox for lead correspondence with rich-text compose, formatted HTML replies and a plain-text view. The production pilot is available to Admins. Workspace Admins can grant access to other active members under Inbox Beta. The [email guide](docs/EMAIL.md) describes event rules,
pre-production verification and rollback.

[Release announcement preview](site/assets/screenshots/email-release-announcement-demo.jpg) · [Weekly digest preview](site/assets/screenshots/email-weekly-branded-demo.jpg) · [Dark-mode preview](site/assets/screenshots/email-weekly-dark-demo.jpg)
or [review the email preferences on a phone](site/assets/screenshots/email-preferences-demo.jpg).

### Calendar subscriptions

Calendar → Subscribe shows whether private links are available. When paused,
new links and refreshes are blocked. The [privacy gate](docs/observability.md#calendar-link-verification)
and [manual client checks](docs/CALENDAR-ACCEPTANCE.md) must pass before activation. Download .ics remains a separate one-time export. Never share a link.

![Calendar subscription preview using fictional data](site/assets/screenshots/calendar-subscription-demo.jpg)
