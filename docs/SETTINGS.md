# Customize SalesDrone

Settings guide for **v2.20.1**. Desktop groups expand to reveal their sections; mobile uses a grouped Settings section selector. Admin-only sections are hidden for other members. Changes to workspace data are authorized by the API, not by navigation.

## Personal → Profile

**Who/where:** Personal account; read only.

**API:** GET /api/v1/me; GET /api/v1/me/activity.

**Permissions:** Verified Google sign-in; active member, App Check and own counts only for activity.

### Name, email and profile photo

**Default:** From Google.

Displays the verified Google identity and its profile photo, with initials as a fallback. These details are not edited in SalesDrone.

Change the source profile in Google, then sign in again.

### Workspace role and access

**Default:** Granted by an administrator.

Shows whether this identity has live membership. Signing in alone does not grant lead access; unapproved identities see synthetic demo data.

Permissions are enforced server-side, including direct links and API requests.

### Activity streak

**Default:** No activity before rollout.

Shows your current and personal-best streaks and daily counts for 13 weeks. Qualifying actions are manually logged lead calls and shared lead tasks you complete.

A day with at least one qualifying action counts. An active yesterday keeps the current streak alive through today. Changing your timezone affects new activity without moving earlier dates.

**Example:** Open Profile and select a day to see its count.

## Personal → Appearance & time

**Who/where:** Personal preference.

**API:** GET /api/v1/me; PATCH /api/v1/me.

**Permissions:** Active member; own preferences.

### Theme

**Default:** System.

Choose System, Light or Dark. System follows the device preference. The top-right theme control offers a quick switch. The quick switch shows sun and moon icons in a compact pill; a solid indicator marks the active mode. Tap or use Enter/Space to switch. Reduced motion removes the indicator transition.

Saved appearance applies to your account; the browser also remembers a local fallback. Demo appearance is local. On desktop, lead blade width is adjusted directly in Leads using its left edge (double-click resets it); expand opens a dedicated lead page. That width is remembered only in the current browser, separately from account preferences; double-click the edge to reset it.

### Accent palette

**Default:** Ocean.

Choose Ocean, Forest, Plum, Terracotta or Black & white. Light, Dark and System each use matching Material 3 colour roles.

Saved with your account through PATCH /me. The full SalesDrone mark follows your accent. The original compact icon and favicon remain available. The demo stores its own choice in the browser.

**Example:** Choose Plum with Light or Black & white with Dark.

### Interface font

**Default:** Standard (Astryx Neutral Figtree).

Choose Standard, Inter, Source Sans 3, Lora, Open Sans, Source Serif 4, Patrick Hand or Caveat. The preview shows your selection before you save. Standard uses Figtree. Inter, Open Sans and Source Sans 3 also change controls. Serif and handwriting choices apply to comments, messages and notes while controls keep Figtree. To resize the interface, use Display scale. Font files are self-hosted, with no runtime Google Fonts request.

Saved on your own account through PATCH /me and returned by GET /me. Older clients that omit fontStyle preserve it. Book mode uses its own handwriting fonts and restores your selected font when disabled. Branding, phone numbers and technical code retain their established fonts. Other users are unaffected. Demo choices are a guarded browser-local fallback.

**Example:** Choose Inter for a compact interface or Lora for an editorial serif style, inspect the sample, then save. Standard restores the original pairing.

### Display zoom

**Default:** 100% (Standard).

Choose 85%, 90%, 100%, 110% or 125% for your own workspace on phones, tablets and desktops. Save changes applies the preference on the current device and future signed-in sessions. Default is 100%. Smaller zoom preserves usable touch targets; it does not disable browser or pinch zoom.

Stored on your account through GET/PATCH /me; other members are unaffected. Choose 100% to reset. Browser zoom and pinch zoom remain available. Older clients preserve an omitted displayScale; missing or unsupported values fall back to 100%. Demo choices stay browser-local and cannot override an authenticated member preference.

**Example:** On a phone choose 90% to fit more content, or 110% for larger text, then save. Return to 100% to reset. Additional desktop columns still scroll within the table.

### Book mode

**Default:** Off.

A personal notebook layout with handwriting, section tabs and paper pages throughout the workspace. The lead index shows one sheet at a time. Scroll, swipe or use Previous and Next to turn it. Opening a lead turns to its existing detail page, with Comments and editing available. Phone numbers remain monospace.

Select Book mode and save preferences. Your account stores bookMode; other members are unaffected. Light/Dark/System and the quick light/dark toggle remain independent. Omitted bookMode in older API clients preserves the saved value; missing preferences default off. Demo/guest preference is a guarded local fallback. Page turns are brief and follow the device’s reduced-motion preference. Returning to the lead index restores the sheet and focus to the entry you opened when it is still loaded.

**Example:** Enable Book mode with Light for ivory paper, then use the top-right toggle for warm night reading. Turn Book mode off and save to restore the standard workspace.

### Display timezone

**Default:** Asia/Kolkata for live accounts.

Use an IANA timezone, such as Asia/Kolkata or Europe/London. It controls displayed dates, dashboard calendar boundaries and automatic reminder interpretation.

Save preferences. Manual reminder forms label the device timezone they use; already scheduled instants do not move.

**Example:** Set Europe/London before adding a note saying “tomorrow morning”.

### Dashboard grouping (Today → Group leads by)

**Default:** Automatic: first available category field.

Set directly on the Today dashboard. Choose Enquiry status, Sales stage, source, sector, location or an active custom text/dropdown field. Sales stage remains explicitly selectable for analytics even when hidden from forms. Other hidden/retired fields are excluded; Automatic keeps its visible-field fallback.

Personal account preference through GET/PATCH /me and GET /dashboard. Changes apply immediately to the two lead distribution charts. Partial/older preference saves preserve the choice. Workflow stages, KPI definitions and AI brief inputs remain unchanged. Show up to 20 groups plus Other values; aggregates and values exceeding filter limits have no direct drill-through. Demo saves are browser-local. Headings, descriptions and notes follow the effective configured field label.

**Example:** Hide Sales stage in Manage fields, then leave Automatic or choose Enquiry status on Today. A field that later disappears falls back with a notice; choose another field to replace the saved selection.

### Illustrated lead avatars

**Default:** On.

Choose illustrations or name initials for leads without an uploaded photo. This applies to your account in this browser.

Changes apply immediately. Uploaded photos remain visible. Staff pictures and shared icon choices stay unchanged.

**Example:** Turn off illustrations to see AR for Ananya Rao. Select AR on the lead page to upload a photo.

## Personal → Notifications & devices

**Who/where:** Personal browser/device.

**API:** GET/POST /api/v1/devices; POST /api/v1/devices/{id}/test; DELETE /api/v1/devices/{id}.

**Permissions:** Active member; own devices; Google/App Check.

### Enable notifications

**Default:** Not registered until enabled.

Requests browser notification permission and registers this device for Firebase Cloud Messaging. In-app notifications remain available even when push is blocked.

Allow the browser prompt. On supported iPhone/iPad versions, install the web app on the Home Screen and enable it there. Delivery can be delayed by the OS.

### Send test

**Default:** On demand.

Sends a synthetic readiness notification to the selected registered device.

FCM acceptance does not prove the device displayed it. Check the browser permission and OS settings if it is absent.

### Revoke a device

**Default:** Enabled registrations remain until revoked or invalidated.

Stops future push delivery to that registration. Revoking this browser also deletes its local messaging registration.

In-app reminders and notifications are retained. The notification bell lets you mark inbox items read or unread.

## Personal → Archives

**Who/where:** Workspace records within your current lead scope.

**API:** GET /api/v1/archived-leads; POST /api/v1/leads/{id}/archive; POST /api/v1/leads/{id}/restore.

**Permissions:** Active member with leads:read; archive/restore additionally require leads:edit and current record version. PAT restoration requires leads:archive..

### Archived leads

**Default:** No archived leads until records are archived.

Lists archived leads in Settings in 30-record pages with contact details and stage. Only permitted leads are returned, including when opening direct links. Archived leads stay outside the active pipeline and cancelled reminders remain cancelled.

Refresh reloads the first page. Load more follows a signed, access-bound cursor. View lead record opens without restoring. Restore lead confirms and returns a permitted record to the active list, retains suppression and shared contacts, and never reschedules cancelled outreach. Administrative tasks retain state. No permanent deletion here.

**Example:** Archive a lead from its record, then open Settings > Archives. Older archives display Date not recorded instead of inventing an archive date.

## Workspace → Reports & lead access

**Who/where:** Workspace-wide; Admin only.

**API:** GET/PATCH /api/v1/workspace-settings.

**Permissions:** Read: leads:read (PAT configuration:read). Write: Admin + members:write + Google/App Check; expectedVersion.

### Allow Excel reports

**Default:** On.

Lets members with lead access export matching lead fields and selected columns from Leads → Export Excel. Admins are also subject to this switch.

Turning it off blocks the report API as well as hiding the action. Leads Management sets the default for non-Admins. People & access sets individual exceptions. It does not prevent copying data a person is already authorized to read. PAT reports require leads:export.

**Example:** Filter Sector equals MEP, choose phone and company, then export all matching pages.

### Non-admins see assigned leads only

**Default:** On.

Caps every non-admin at assigned scope, including members whose configured scope is All leads. Admins retain their existing scope.

Applies to lists, direct links, reports, dashboards and reminder/notification eligibility on the next API request. Existing UI sessions recheck on focus/every minute. Off restores configured member scope; it does not broaden an assigned member.

**Example:** Keep on for SDRs working separate portfolios.

## Leads Management → Feature access

**Who/where:** Workspace-wide for non-Admin members.

**API:** GET/PATCH /api/v1/workspace-settings; effective access in GET /api/v1/me.

**Permissions:** Admin with members:write and a current version can save. Existing member grants and lead scope still apply..

### Export leads by default

**Default:** On.

Controls exports for non-Admin members who use the workspace default. The workspace-wide Allow Excel reports setting must also be on.

Turn off to grant exports only to selected members. Open People & access and use Edit access to allow or block a member individually. Previously downloaded workbooks remain available.

### Use AvinyaIntelligence

**Default:** On.

Allow dashboard insights, score views and refresh, automatic note reminders, Lead Assistant, and AI-assisted Hygiene.

Off denies AI access and stops pending member note analysis when the worker rechecks. Existing reminders, standard dashboard charts, and non-AI Hygiene scans remain available with existing permissions. Restoring access does not change personal preferences or member grants.

## Leads Management → Field definitions

**Who/where:** Workspace-wide; Admin only.

**API:** GET/PATCH /api/v1/field-options.

**Permissions:** Read: leads:read (PAT configuration:read). Write: members:write via Google/App Check; expectedVersion.

### Built-in field names

**Default:** Standard enquiry labels.

Rename display names for existing lead fields. The internal API keys, stored values, field types and validation semantics stay fixed. Names must be nonempty, distinct and no more than 80 characters.

Shared forms, table/filter labels and report headers use the configured names after refresh.

**Example:** Rename Sector to Business segment without changing the zone API key.

### Field visibility

**Default:** Visible.

Use the trash icon to remove standard fields from enquiry entry and configurable columns, filters and new reports where applicable. Use the restore icon to bring them back. Customer name is optional. New manual enquiries always need a phone number and enquiry date, including in workspaces with older field layouts. A disabled delete control explains the minimum requirement.

Existing records and values are preserved. This is workspace-wide presentation configuration, not authorization or removal of sales-stage, call, assignment, suppression or review workflows. Removing Country code uses the first configured country code for new manual enquiries; existing contacts retain their country code. A hidden Sales stage defaults new enquiries to New.

**Example:** Remove Phone number when you collect Email instead, or remove Sector and restore it later.

### Custom field name, type and required flag

**Default:** No custom fields.

Add up to 30 custom fields: text, long text, number, date, phone number, dropdown, multi-select or checkbox fields with stable cf_ identifiers. Choose a unique label and optionally make the value required. Existing IDs stay fixed. Admins can edit the type of an active custom field. The saved values remain attached to the same field ID and new edits follow the chosen type.

Required rules apply to new manual entries or explicit custom-value edits. Import can map an existing compatible custom field. Only Admins can create new workspace fields during mapping.

**Example:** Product dropdowns use Multi-select. Existing selections carry over.

### Custom dropdown and multi-select choices

**Default:** Provided when creating the field.

A custom dropdown or multi-select needs at least one distinct nonempty choice. Choice labels are bounded and case-normalized duplicates are rejected.

Removing a choice preserves unchanged historical values but prevents new use of that retired value.

### Rename a saved choice

**Default:** No rename pending.

Admins select the exact saved value, enter a unique new name, and choose Rename across leads. This uses the versioned field-options PATCH.

Changes the shared label on active and archived leads. Other saved selections stay intact. Save one replacement at a time.

**Example:** Rename Sample board to Sample board plus. Leads that selected Sample board adopt the new name.

### Retire/remove a custom field

**Default:** Active.

Remove an unused custom field from new-entry controls without erasing historical lead values.

Retired IDs cannot be reused. Change the type while a field is active to keep its saved values.

## Leads Management → Field order

**Who/where:** Workspace-wide; Admin only.

**API:** GET/PATCH /api/v1/field-options.

**Permissions:** Read: leads:read (PAT configuration:read). Write: members:write via Google/App Check; expectedVersion.

### Enquiry field and column order

**Default:** Existing form, Leads table and export order.

Move built-in and custom fields together. The workspace order is shared and saved by an Admin.

New and Edit Enquiry, the Leads worksheet and Excel export apply the saved order to supported visible fields after refresh. Unlisted fields keep their relative defaults.

**Example:** Put Phone number before Company name.

## Leads Management → Lead page header

**Who/where:** Workspace-wide; Admin only.

**API:** GET/PATCH /api/v1/field-options.

**Permissions:** Read: leads:read (PAT configuration:read). Write: members:write via Google/App Check; expectedVersion.

### Extra lead header fields

**Default:** None.

Choose up to six additional visible built-in or custom fields. The fictional preview shows the draft before saving.

Use the arrows to order the selected fields independently from the general field order. Fields with values appear below the lead name. Valid phone values open the dialer.

**Example:** Show City / location and Product in the lead header.

## Leads Management → Choice lists

**Who/where:** Workspace-wide; Admin only.

**API:** GET/PATCH /api/v1/field-options.

**Permissions:** Read: leads:read (PAT configuration:read). Write: members:write via Google/App Check; expectedVersion.

### Enquiry sources

**Default:** Direct enquiry, Website, Referral, Exhibition, Social media, Other.

Maintain where enquiries originate.

Used in lead capture, filters and imports. Existing historical values remain readable. Replace one choice per save to rename it across existing records.

### Cities / locations

**Default:** No preset list.

Add city/location suggestions appropriate to the business.

The same configured options are reused by shared controls; old records are preserved. Replace one choice per save to rename it across existing records.

### Sectors

**Default:** No preset list.

Add industry, territory or sector choices matching your sales process.

The underlying key remains zone even if you rename its label in Lead fields. Replace one choice per save to rename it across existing records.

### Enquiry statuses

**Default:** Call/WA done, Samples sent, Won/Order placed, Quoted.

Maintain spreadsheet enquiry status choices separately from sales stages and call outcomes.

Historical enquiry status is not automatically treated as a stage transition. Replace one choice per save to rename it across existing records.

### Sales stages

**Default:** New, Working, Qualified, Meeting booked, Nurture, Disqualified, Won.

Add sales stages and arrange the sequence used by forms, journeys and dashboard funnel.

Protected baseline workflow values are retained. A current-stage funnel is not a historic conversion rate. Replace one choice per save to rename it across existing records.

### Call outcomes

**Default:** Standard connected / unanswered call outcomes.

Customize the available results of a phone call while retaining protected workflow outcomes.

Changing choices does not rewrite old call records. Replace one choice per save to rename it across existing records.

### Call dispositions

**Default:** None, Interested, Not interested, Callback requested, Do not contact.

Describe the contact’s response separately from the technical call outcome.

Do not contact is protected and suppresses outreach; renaming a field does not remove suppression rules. Replace one choice per save to rename it across existing records.

### Phone country codes

**Default:** +91, +1, +44, +971, +65, +61.

Maintain country dialing prefixes used in contact entry.

Preserves original phone input and normalized duplicate checks. Each choice list supports up to 100 distinct values of up to 100 characters.

## Intelligence → Dashboard insights

**Who/where:** Workspace-wide; Admin only.

**API:** GET/PATCH /api/v1/ai-settings.

**Permissions:** Admin + members:write + Google/App Check; PAT access denied; expectedVersion.

### When to get insights

**Default:** When I ask (manual).

Manual shows a compact Get insights / Refresh insights action. When the dashboard opens requests insights once per visit and hides the button.

Recent matching cached briefs are reused. Chart refreshes do not regenerate. Automatic mode can use more model requests; failures do not loop.

### Instructions for insights

**Default:** Default grounded sales briefing.

Customize focus, tone and language, up to 4,000 characters. Blank text uses the displayed default; Use default clears custom guidance, and Save preferences applies it.

Applies to dashboard prose, not scoring factors or automatic reminder interpretation. Guidance cannot expand access, invent evidence or contact leads. Changes invalidate cached/stale in-flight briefs.

**Example:** Use concise Tamil bullets, focusing first on overdue callbacks and missing qualification context.

## Intelligence → Automatic reminders

**Who/where:** Personal preference.

**API:** GET /api/v1/me; PATCH /api/v1/me.

**Permissions:** Active member; own preferences; scheduling also requires activities:write and tasks:write.

### Automatically schedule follow-ups from notes

**Default:** On.

New lead notes and call comments are analyzed by Gemini for a clear dated next step. Conditional, conflicting or vague instructions need review.

Disabling stops pending analysis and new automatic extraction; it does not delete existing tasks. Manual tasks/edits take priority. Imported historical comments do not schedule new reminders.

### Default time

**Default:** 10:00.

Time of day used when an inferred dated follow-up has no explicit time.

Uses your display timezone; exact written times take precedence.

**Example:** “Call tomorrow” uses 10:00 unless you choose another default.

### “Next week” means

**Default:** Seven days after the note.

Choose seven days after the note or next Monday for ambiguous next-week wording.

Only ambiguous relative wording uses this preference; named dates/weekdays remain explicit.

### Move relative dates to a working day

**Default:** Off.

Moves qualifying relative dates without an explicit time from a weekend to the next working day.

Exact dates and named weekdays are kept as written; this is not a configurable holiday calendar.

## Intelligence → Lead scoring

**Who/where:** Workspace-wide; Admin only.

**API:** GET/PATCH /api/v1/scoring-settings.

**Permissions:** Read: leads:read (PAT configuration:read). Write: members:write + Google/App Check; expectedVersion.

### Enable lead scoring

**Default:** On.

Controls background evidence-based qualification under the workspace model.

Off disables scoring; it does not fabricate zero scores or delete historical lead data.

### Factor label, group and evidence condition

**Default:** Commercial construction / wholesale defaults.

Define what counts as Fit, Intent or a Red flag. Gemini must cite recorded evidence rather than guess. Conditions are 10–600 characters; labels up to 80; up to 30 factors.

Condition/factor changes require fresh evidence analysis. Missing evidence remains unknown. This is sales prioritization, not a credit, licensing or safety verification.

**Example:** Add an Intent factor for a documented active RFQ.

### Factor weight and enabled flag

**Default:** Default positive weights and red-flag penalties.

Give enabled factors integer weights from 1 to 100, or disable an irrelevant factor. Keep at least one enabled Fit or Intent factor when scoring is on.

Positive matches are normalized against enabled positive weights; red flags subtract points; the result is clamped to 0–100. Weight-only edits can recalculate without new extraction.

### Add/remove factors

**Default:** Default factor set.

Add business-specific signals or remove irrelevant ones. Stable factor identity ties evidence to the model.

Background scans are bounded; bulk changes are not guaranteed to finish immediately. Inspect evidence coverage, not just the score.

## Intelligence → Lead research

**Who/where:** Workspace-wide reporting rules; Admin writes.

**API:** GET/PATCH /api/v1/lead-research-settings; GET/POST /api/v1/lead-assistant/index.

**Permissions:** Active lead readers may read safe reporting configuration. Google/App Check Admin + members:write and expectedVersion required for settings changes; enabling or rebuilding the workspace-wide index additionally requires All leads scope. No PAT access..

### Converted stages

**Default:** Empty; Setup required.

Choose the current Admin-configured stages representing converted leads.

Exact current counts use these choices. Calendar-month counts use recorded entries into this group; each lead counts at most once per requested month. Creation/import and moves within this group do not count.

### Failed stages

**Default:** Empty; Setup required.

Choose the stages representing failed enquiries. Converted and failed groups must be disjoint.

Current failed counts use the full accessible active cohort. Failure themes use only retrieved, source-verified evidence from currently failed leads.

### Archive-review stages

**Default:** Empty; no archive suggestions.

Choose stages eligible for manual archive review.

A finding additionally requires recorded last contact older than the threshold and no pending task. No automatic archive, merge, deletion or outreach.

### Inactivity threshold

**Default:** Not configured.

Choose 1–3650 days since last recorded contact.

A missing last-contact date does not establish inactivity. Age, low scores or shared phone numbers alone do not create archive candidates.

### Reporting timezone

**Default:** Asia/Kolkata.

Choose a valid IANA timezone for calendar conversions and Assistant reminder periods. Weeks run Monday through Sunday.

Monthly windows include the first calendar day and exclude the first day of the following month. February, leap years and timezone boundaries follow the calendar.

### Knowledge indexing

**Default:** Off.

Opt in to a Gemini embedding backfill and incremental private search index. Existing server-side Gemini credentials are reused; no browser secret.

Enabling queues a bounded initial scan. Source edits atomically queue updates. Retrieval uses Firestore vectors with ACL prefilters and current source checks. Counts work independently of indexing. Index processing is bounded and may lag; failed jobs can be retried by an Admin rebuild.

## Workspace → Developer settings

**Who/where:** Personal credentials; Admin only.

**API:** GET/POST /api/v1/personal-access-tokens; DELETE /api/v1/personal-access-tokens/{id}.

**Permissions:** Admin + members:write + Google/App Check; tokens cannot manage tokens.

### Personal Access Token name

**Default:** Provided on creation.

A descriptive name of 1–80 characters helps identify an integration.

Names are metadata, not secrets or unique identifiers.

### Permission scopes

**Default:** Explicit selection required.

Select only needed data operations. Scopes intersect the current owner’s capabilities and effective lead scope. Read leads and Export leads are separate. Batch editing has its own leads:bulk-edit scope. Lead files use attachments:read and attachments:write; old tokens do not gain these scopes automatically. Reassignment in a batch also requires assignments:write. Read-only MCP tokens can select team:read and people:read for Admin Team reports and the minimal id/name/active directory. Existing tokens gain no scopes automatically. These scopes do not grant member administration. tasks:read also reads shared tasks on an accessible lead; unrelated personal reminders remain private.

Tokens cannot manage people, workspace settings, devices, other tokens or AI generation. The live Swagger portal lists each route’s scope. See the generated scope catalog below.

### Expiry

**Default:** 30 days.

Choose 7, 30 or 90 days. Up to 20 active tokens are allowed per owner.

Expiry and scopes are immutable; issue a replacement to change them.

### Copy a newly generated token

**Default:** Shown once.

Save the secret directly in your integration’s secret manager. SalesDrone stores a hash and cannot recover the full token later.

Never put it in URLs, screenshots, code or documentation. A lost creation response requires revoking its metadata and generating a replacement.

### Revoke a token

**Default:** Active until expiry/revocation.

Stops subsequent authorization using that credential.

Already completed operations are not undone. Demoting/suspending the owner also blocks access.

### Swagger API portal

**Default:** Same-origin /api/docs.

Inspect request schemas, permissions and examples. Trying a write request changes real records.

Authorization stays in tab memory. Clear it when finished, especially on shared devices.

### API token scope catalog

- **team:read** — Read Admin Team workload and recorded activity.
- **people:read** — Read the minimal Admin people directory.
- **attachments:read** — List and download permitted lead files.
- **attachments:write** — Upload and remove permitted lead files.
- **leads:bulk-edit** — Preview and apply atomic batch lead edits.
- **leads:export** — Export filtered lead report pages when enabled.
- **leads:read** — Read leads and stage history.
- **leads:create** — Create enquiries.
- **leads:edit** — Update lead details.
- **leads:archive** — Archive or restore leads (no permanent deletion).
- **assignments:write** — Assign leads to permitted members.
- **activities:read** — Read comments and calls.
- **activities:write** — Add/correct comments and calls; notes may schedule reminders.
- **tasks:read** — Read your accessible reminders.
- **tasks:write** — Create, edit and delete reminders.
- **imports:read** — Read your import jobs and errors.
- **imports:write** — Preview and commit enquiry imports.
- **scores:read** — Read reported lead scores.
- **dashboard:read** — Read dashboard and summary data.
- **configuration:read** — Read lead fields, choices and scoring configuration.
- **notifications:read** — Read your notification inbox.
- **notifications:write** — Mark your notifications read or unread.

## Workspace → People & access

**Who/where:** Workspace access; Admin only.

**API:** GET /api/v1/members; GET/POST /api/v1/invitations; DELETE /api/v1/invitations/{id}; PATCH /api/v1/members/{uid}; GET /api/v1/lead-assignees; GET /api/v1/team; GET /api/v1/team/members/{uid}/activities.

**Permissions:** members:write + Google/App Check; PAT access denied.

### Invite by verified Google email

**Default:** No access until granted and accepted.

Invite the intended Google account. Invitations expire after seven days and can be revoked.

The invitation binds to the verified identity that accepts it. Merely signing in does not grant live data.

### Role

**Default:** Viewer or SDR chosen for each grant.

Viewer can read leads. SDR can also create/edit leads, record activity and manage tasks. Administrative capabilities are reserved for protected administrators. Lead editors may batch edit permitted records and upload/remove their lead files; readers may list/download permitted Ready files. Effective assigned-only policy applies to files as well. Admins can open Team insights and read member workload/authored activity within current lead scope. Team defaults to a 30-day UTC window, with 7/90-day alternatives; this is a local page selection and is not a grantable SDR capability. Active membership is distinct from online status. No PAT access or personal reminder visibility is added.

This screen does not promote other users to Admin or edit protected bootstrap admins.

### Configured lead scope

**Default:** Assigned.

Choose Assigned or All leads for a member. The workspace assigned-only cap still limits non-admins when enabled.

Changing scope applies server-side; old cursors/cached context cannot grant broader access.

### Export leads

**Default:** Use workspace default.

In Edit access, choose Use workspace default, Allow or Block for a non-Admin member. Allow Excel reports must be enabled. The member can export only leads they can access.

The server checks the current permission for every export page. Blocking hides Export Excel when the member session refreshes. Saving a member edit changes its version and invalidates old export cursors.

**Example:** Turn off Export leads by default, then set Export leads to Allow for each member who needs it.

### Detailed permissions

**Default:** Role preset unless customized.

Fine-tune non-administrative actions while retaining lead-read access. Lead readers can view shared lead tasks and responsibility on Tasks and inside the lead; lead editors can complete or reschedule Pending shared work without tasks:write. Personal reminders and delivery remain private. Import history, import writes and shared-import access can be granted separately; writes/sharing require import history permission. Lead create/edit permissions and effective lead scope still apply to import execution.

Removing a capability blocks subsequent relevant operations. UI visibility alone is not authorization.

### Suspend/restore membership

**Default:** Active after valid acceptance.

Disable a member’s live workspace access without deleting their historical work.

Current API requests, token checks and worker delivery eligibility use active membership. Re-enabling restores only the configured role/scope/capabilities.

### View own import history

**Default:** Off for Viewer/SDR; available to existing import-capable Admins.

Grant imports:read to view the member’s import jobs and permission-filtered row results.

Read-only access does not allow uploads, review decisions, commits or deletion. Applies on the next server request after an Admin saves permissions.

**Example:** Grant shared history to a reviewer; grant write access only when they should execute imports.

### Prepare and execute imports

**Default:** Off for Viewer/SDR; available to existing import-capable Admins.

Grant imports:write with imports:read. New rows also require leads:create; matched updates require leads:edit.

Own new leads are assigned to the uploader; a different executor cannot change that planned assignment or bypass scope. Applies on the next server request after an Admin saves permissions.

**Example:** Grant shared history to a reviewer; grant write access only when they should execute imports.

### Access shared imports

**Default:** Off for Viewer/SDR; available to existing import-capable Admins.

Grant imports:share with imports:read to list and view other uploaders’ jobs. Add imports:write to review/resume their jobs.

Incoming rows and matched leads outside the member’s current lead scope are redacted and cannot be updated. Shared access never implies lead access or promotes the member to Admin. Applies on the next server request after an Admin saves permissions.

**Example:** Grant shared history to a reviewer; grant write access only when they should execute imports.

### Hygiene and Assistant grants

**Default:** Admins have access; other members have none.

Grant Hygiene read, run or AI summaries and Lead Assistant separately in People & access. Run/AI also require Hygiene read.

Every grant intersects current lead access, assigned-only workspace policy and active membership. Reports and chats remain creator-private; revocation prevents further reads and in-flight publication. No PAT access is added.

## Workspace → Lead data management

**Who/where:** All active and archived lead data across the workspace.

**API:** GET /api/v1/lead-data-reset; POST /api/v1/lead-data-reset/preview; POST /api/v1/lead-data-reset; POST /api/v1/lead-data-reset/{id}/resume.

**Permissions:** Active Admin with members:write and leads:read, verified Google sign-in and App Check. All PAT access denied..

### Permanently clear lead data

**Default:** No deletion; requires an explicit new preview and confirmation.

Review current approximate total/archived lead counts, type DELETE ALL LEADS exactly and acknowledge permanent workspace-wide deletion. The preview is owner-bound and expires after ten minutes. Leads added before confirmation are included too.

After acceptance the operation cannot be cancelled. Lead changes and background processing pause for a five-minute in-flight grace period, then the existing scheduled worker removes records/files in resumable batches. Users, roles, permissions, configuration, personal preferences, standalone personal reminders, security audit and telemetry delivery evidence are retained. All old API idempotency receipts are redacted and expire, including standalone-operation retries. Removed imports must be uploaded anew. No in-app undo; provider backup/soft-delete retention is outside this control.

**Example:** Use this only to start a fresh pipeline. Export first if needed; a report is not a full file/history backup.

### Cleanup status and retry

**Default:** Idle.

Status refreshes while this section is open. Waiting, Running, Blocked and Completed are persisted. You may leave and return; cleanup continues independently of the browser.

Refresh status checks progress immediately. A failure retains the pause and cursor. After fixing service/storage access, an Admin can Retry cleanup with its current version. There is no automatic rollback or cancellation after partial deletion. Counts reflect acknowledged batch work; provider deletes retried after a crash may be undercounted. Imports and other lead-data writes pause with a cleanup-in-progress message and Retry-After guidance. Wait for Completed before retrying; the delay is not an estimated completion time.

**Example:** A network error does not mean cleanup was rejected. Refresh status or retry the same confirmation request; stable operation IDs prevent another reset.

## About → About SalesDrone

**Who/where:** Product information and a browser-local usage analytics preference.

**API:** No workspace API; the browser stores the preference locally.

**Permissions:** Product information is public to demo and live members; analytics control is available to live members on production hosts.

### Story, mission and version

**Default:** Current installed release.

Explains why SalesDrone exists and shows the application version.

Refresh after a release to load current assets. This page does not change business data.

### Allow usage analytics

**Default:** Off.

Opt in to Google Analytics counts for workspace page categories. This choice is specific to the browser and site address.

Takes effect immediately. Turning it off stops new page measurements. Only fixed page categories are shared; lead details, search terms and account identifiers are excluded. Demo and emulator use is excluded.

**Example:** A visit to any individual lead counts under Leads.

## Personal → Email preferences

**Who/where:** Personal workspace member.

**API:** GET /api/v1/email/preferences and PATCH /api/v1/email/preferences.

**Permissions:** Active membership, Google sign-in and App Check. Writes require the current expectedVersion..

### Email me lead updates

**Default:** On unless turned off.

Choose whether to receive assignments and configured outcome updates for accessible leads.

The workspace master switch and per-event switches also apply.

### Email me shared task updates

**Default:** On unless turned off.

Choose whether to receive updates made by teammates on shared tasks you own.

Private reminders and your own task changes do not generate mail.

### Email me release announcements

**Default:** On unless turned off.

Choose whether to receive new-version highlights and the release notes link.

Your saved choice applies to queued announcements and future releases.

### Daily task reminder

**Default:** On at 9:00 a.m..

Choose a local send time for your shared lead task summary.

Includes due and overdue counts, the next deadline and the oldest overdue age when available. Empty days are skipped.

### Weekly task recap

**Default:** On Monday at 9:00 a.m..

Choose a weekday and local send time. The recap covers the previous Monday through Sunday.

Shows completed tasks, distinct leads and work due in the next seven days. Open the email link to review your completed lead tasks for the period. Empty weeks are skipped.

### Digest time zone

**Default:** Your existing account time zone until saved.

Use an IANA time zone such as Asia/Kolkata.

A missing or ambiguous daylight-saving time skips that day. Scheduling changes apply to upcoming runs.

### Choose takeaways with AvinyaIntelligence

**Default:** Off.

Allow a brief takeaway chosen from verified task facts.

Also requires your current AI access. When unavailable, both digests still show the verified summary.

## Workspace → Email notifications

**Who/where:** Workspace.

**API:** GET/PATCH /api/v1/email/settings, POST /api/v1/email/preview, POST /api/v1/email/test and GET /api/v1/email/deliveries, GET/PATCH /api/v1/email/beta/settings.

**Permissions:** Admin role with members:write, Google sign-in and App Check. Writes require expectedVersion where documented..

### Enable workspace email

**Default:** On after workspace rollout.

Enable email for the workspace after the environment sender is ready.

Pausing or changing workspace email policy invalidates pending work from the old policy. In-app notifications continue.

### Email release announcements

**Default:** On after workspace rollout.

Send the highlights and release notes link after the app and public notes for a version are live.

Production only. The workspace switch and the recipient’s personal release preference also apply. Each release is sent in bounded batches.

**Example:** Members receive a What’s new in SalesDrone message for a new version.

### Email event switches

**Default:** On unless turned off.

Switch access, lead, shared task, daily and weekly events on or off.

Routine delivery follows member preferences. Outcomes use configured Lead research mappings.

### Outcomes for unassigned leads

**Default:** None.

Choose an active member with all-lead visibility to receive configured outcomes for unassigned leads.

If the chosen member loses access the worker suppresses the delivery.

### Template preview and test send

**Default:** Synthetic preview; test sending available when provider setup is ready.

Review each layout and plain text. An Admin can queue a test every five minutes.

Pre-production uses a controlled destination. Delivery history records queued, accepted, delayed, delivered, failed or suppressed states.

### Enable Email Beta

**Default:** Off; no selected members.

In Inbox Beta, enable lead email after sender setup and grant access to up to 50 active members.

Admins have access when enabled. Members with current lead access can read linked conversations in formatted HTML or plain text. Unlinked, linking and deletion are Admin-only. Reload the workspace after saving an access change.

## Settings audit trail

Saved live changes are recorded with actor, timestamp, action and changed control keys, and queued atomically for Dynatrace. Exported identities are hashed and values, prompts, labels and credentials are excluded. Unchanged saves, failed/denied writes, read-only controls, OS-resolved changes and local demo preferences are not reported as setting changes. Send test retains action telemetry. No audit viewer or audit API scope is added; authorized operators inspect the server-side records. See the settings audit guide for coverage, retries and limits. Operator diagnostics: TELEMETRY_DEBUG_UNTIL defaults to unset/off and is scoped to one backend function runtime. Only deployment operators can set it; there is no member/Admin HTTP API or in-app control. It accepts an ISO expiry at most 15 minutes ahead, then stops DEBUG output automatically. Privacy allowlists and durable audit delivery are unchanged.

See [settings audit coverage and delivery](SETTINGS-AUDIT.md).

## Operator environment configuration

### Firebase project and identity

Operators configure Firebase Auth Google provider, authorized domains, App Check, Hosting, Firestore rules/indexes and the deployed Functions project. These are not editable through business Settings. See SETUP.md and RELEASE.md. Never weaken deny-all client Firestore rules to customize the app.

### AI and notification services

GEMINI_API_KEY stays in Secret Manager; GEMINI_MODEL is server configuration. VITE_FIREBASE_VAPID_KEY and VITE_FIREBASE_APPCHECK_KEY are public browser identifiers configured by deployment. The browser must be rebuilt for VITE changes; never put Gemini or ingestion secrets in VITE variables.

### Dynatrace and releases

DYNATRACE_API_TOKEN is a protected server/workflow secret; DYNATRACE_TENANT_URL selects the approved ingestion tenant. VITE_ENABLE_RUM controls loading the approved browser tag. Approved live members use verified-email RUM tags; backend actors remain hashed and Replay stays disabled. Retention/consent and tenant query permissions are managed in Dynatrace separately.

### Safe customization procedure

Use synthetic data to test changed fields, options, scopes and reminder rules. Save with the current version; if another admin changed the record, reload before retrying. Do not rewrite historical data or rotate project secrets through the UI. Export/report files are private local files, not public documentation assets.

See [setup](SETUP.md), [API contracts](API.md), [reports](REPORTS.md), [intelligence](INTELLIGENCE.md), [security](../SECURITY.md) and [release checks](RELEASE.md) for detailed procedures. This file is generated from settings-reference.json and the shared UI section catalog; run npm run docs:settings after changes.
