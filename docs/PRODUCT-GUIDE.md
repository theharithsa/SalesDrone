# SalesDrone product handbook

Version 2.22.0

[Complete settings reference](SETTINGS.md) · [API guide](API.md) · [Technical architecture](TECHNICAL.md)

## Getting started and signing in

Everyone

1. Open SalesDrone and choose Continue with Google. Use the account your administrator approved. Allow the sign-in window; if your browser blocks it, use the redirect sign-in option.

2. An approved active member enters the live workspace. An unapproved identity sees isolated demonstration records. Signing in alone does not grant access to company leads.

3. Use the homepage to see what SalesDrone does. Choose Explore the demo beside sign-in, or Open sample workspace near the end of the page. Changes are temporary and reset when you leave or choose Reset demo.

4. Check your profile and timezone in Settings before scheduling follow-ups. Enable notifications on each browser where you want alerts.

5. To install SalesDrone as a web app, open it in Safari on macOS Sonoma or later and choose File > Add to Dock. In Chrome on Android, use the browser menu to install it or add it to your home screen.

SalesDrone by AvinyaTech, part of Avinya Enterprises, helps small teams move from enquiry spreadsheets to a clear next step for each relationship. Start with imports, then capture new enquiries through the app form. No telephony integration is implied: you log the outcome of calls you make.

Navigation includes Today, Leads, Tasks, Notifications, Documentation and Settings. Members with import access also see Imports and history. The bell opens an inbox overlay; it does not replace your current working page. Documentation opens this handbook in another browser tab.

On desktop, open Settings in the sidebar and select a group to see its sections. Use the button beside the page path or Collapse sidebar above your profile. The narrow sidebar shows only icons. Hover for names. Use either toggle to expand it again. This browser remembers your choice.

Select your profile at the bottom of the sidebar. Choose your name to open My profile or go directly to Appearance, Settings or Sign out. Help and reminders are above the profile when available. On desktop, click outside the menu or press Escape to close it. On a phone, open More and tap your profile. Tap Close or the shaded area to return to the drawer.

The compact sidebar groups Workspace, Insights and Manage. Group headings collapse sections on desktop or in the phone drawer; the rail keeps destinations reachable. On phones, scroll the drawer to reach your profile. Quick navigation uses the same modules. Team is Admin-only; unavailable modules stay hidden. Coarse-pointer targets remain at least 48px.

![Getting started and signing in — synthetic demo only](../site/assets/screenshots/mobile-account-demo.jpg)

### Questions

**Why do I see sample data after Google login?**

Your identity is authenticated, but workspace membership is missing or inactive. Ask an administrator to approve your account under Settings > Workspace > People & access. Do not enter real customer information in demo mode.

**Does this application call leads automatically?**

No. Phone and email links open your device’s handler. Call logging, reminders and AI analysis help you record and plan outreach; they do not place calls.

## Today: charts, insights and lead breakdown

Members with access to the underlying leads

1. Open Today to review your accessible leads and outstanding work. Check due or overdue tasks before starting outreach.

2. Use Get insights to request a grounded outreach brief in manual mode. If automatic insights are enabled by an administrator, the button is hidden and the brief is requested when you visit the dashboard.

3. Read the selected-field distribution and other charts together with the task list. Use Leads filters to examine the records behind a pattern.

4. Use Chart day below the outreach chart to select a date. Its summary and highlighted point update from the already loaded data; this does not request AI insights.

5. Use Group leads by in the lead distribution panel. Automatic uses Enquiry status when Sales stage is hidden. Your choice is personal and saved immediately; it does not change workflow stages or KPI definitions.

Charts describe current accessible records. The lead breakdown groups counts by your selected field; headings, descriptions and notes use its configured label, whether Zone, Enquiry source or a custom field. Recorded stage history remains in the lead journey.

AvinyaIntelligence uses reported workspace evidence. Insights are suggestions, not guaranteed sales outcomes. Missing information is not proof of disinterest. Administrator instructions shape the brief but do not bypass access controls. Manual mode avoids requesting a new summary on every dashboard visit.

Changing the lead list, completing tasks or refreshing may update aggregates. If a brief seems stale, request another in manual mode. AI availability depends on the server configuration and provider.

Sales stage remains explicitly selectable even when hidden from enquiry forms. Stage choices and chart groups use the Admin-configured list. After another session changes choices, use Refresh workspace to reload them. Automatic still uses the visible-field fallback. Other available categories include configured built-ins and active custom text/dropdown fields. Missing values are a separate group. Select a concrete group to open matching Leads; up to 20 groups are shown and remaining values are combined as Other values. That aggregate and very long text groups have no direct filter. If a saved field is retired, a notice explains the fallback. Demo choices stay local.

![Today: charts, insights and lead breakdown — synthetic demo only](../site/assets/screenshots/dashboard-stage-demo.jpg)

### Questions

**Why is Get insights missing?**

Automatic mode may be enabled, or your identity does not have access to that feature. Check Settings > AvinyaIntelligence > Insights.

**Does this breakdown show historic conversion?**

Use it for current distribution only. Recorded stage history on a lead is the evidence of its actual transitions.

## Team insights

Workspace administrators

1. Open Team under Insights. Overview shows current lead assignment, comments, recorded calls and completed lead tasks. The page defaults to the last 30 UTC calendar days; choose Last 24 hours, Last 7 days, Last 30 days or Custom dates, then use Refresh team to reload.

2. Compare Current workload and Recorded outreach, then review People & progress. Select a member to open their activity, or an assigned count to open their Leads with Assigned to applied.

3. In Member activity, choose a person to read their authored comments and calls, with current corrected text and links to each lead. Load more until no continuation remains.

4. Use the member’s current stage chips to see their assigned lead distribution. Open View assigned leads to work with those records.

This page is Admin-only and follows current lead scope. It does not grant access to private reminders, account credentials or chats. Active/inactive means membership; there is no online-status tracker or employee score.

Assigned leads and stage distribution show current unarchived records. Leads worked counts distinct leads with an authored note, call or recorded stage change in the selected UTC period, even if reassigned later. Imported workbook text and initial/import stage transitions do not count as authored work. Corrections count once under the original author.

Task completion follows the responsible member even when a teammate closes the task. Personal reminders and deleted tasks are excluded. Last recorded work refers to the selected period, not login. Counts are current reads and can change between refreshes.

Reports are bounded to 200 members, 5,000 scoped leads, 10,000 activities, 5,000 tasks and 10,000 stage transitions. An over-limit report fails explicitly rather than presenting partial totals. Choose a shorter period for activity volume or contact an administrator for larger workloads.

![Team insights — synthetic demo only](../site/assets/screenshots/team-demo.jpg)

### Questions

**Why are imported comments missing from work counts?**

Workbook history is preserved on the lead, but uploading it does not prove the importer authored the comments or performed historic calls.

**Why can I not open Team?**

Team requires an active Admin membership with members:write and Google/App Check. It cannot be enabled through a Personal Access Token.

**Are the stage figures conversion rates?**

No. Stage chips show current assignment, and recorded stage-change counts show actual changes. They do not reconstruct missing history or judge performance.

## Leads: capture, search, filters and editing

Members; actions depend on capability

1. Open Leads and select New enquiry. Enter the required phone number, enquiry date and any workspace-specific fields. Admins with assignment access can use Assign to to choose an eligible teammate. Leave Assign to me selected to keep the lead. Save once and wait for confirmation.

2. Type a name, number or comment in the filter bar and press Enter. To narrow the list, choose a field, a comparison and a value. For example, choose Sales stage → Equals → Working, then Enquiry source → Equals → Website. Choose Apply to see leads that match both.

3. Select a customer name to open the full lead page. Use Back to leads to return to your list.

4. On desktop, choose Edit lead to open a side panel. The lead stays visible while you edit. Save your changes or choose Cancel to return to the record.

5. Your saved table layout takes priority. Use Reset to default in Columns and choose Apply to try the new layout. Your workspace controls which fields are available.

6. Select Columns or the hidden column count above the table to choose your view. On phones, swipe across rows or use the arrows to reveal more fields.

7. Select the picture or initials beside the lead name. Choose Upload photo or Replace photo, check the square preview and select Save photo. Without a photo you can also choose an illustration or Use default, then Save avatar.

8. Open a lead, then choose Edit lead inside its details or full page to update an existing enquiry. Save against the current version; reload if another change caused a conflict. Separate enquiries may retain a shared contact while stage or other details change. Changing to another lead’s contact is still blocked.

The source worksheet naming is made readable in the application: Enquiry source, Customer name, Phone number, Company name, City / location, Sector, Enquiry date and Enquiry status. Sales stage is separate from original imported status. Serial number is not a required application field.

Administrators can customize labels and supported field options under Lead fields. Labels change presentation; stable internal field IDs keep imports and API integrations consistent. Retired fields preserve existing data rather than erasing history.

Non-admin lead visibility follows workspace Reports & lead access policy and membership scope. Administrators can require assigned-only access. Filtering and exporting do not grant access to additional records.

Do not contact pauses eligible outreach; a review flag means the contact should be checked before outreach. Archive removes a lead from ordinary active work and cancels pending outreach; it is not permanent deletion.

On a phone, tap the funnel beside the title. Choose suggestions or type to narrow them. Tap Apply to update the list. Reset clears the draft, and Cancel keeps the current results. The magnifying glass opens a quick search.

Company name has its own optional column. In Settings → Personal → Appearance & time, turn off Illustrated lead avatars to show name initials on leads without a photo. This saves immediately in this browser.

To change Sales stage, select the current stage in the table, then choose a stage. The change saves immediately when you have edit access. Open the lead to edit its other details. If the customer-name column is hidden, press Enter or Space on the focused desktop row to open the lead.

Sl. No. counts from 1 in the current order. Sorting or filtering can change the numbers. Open a lead, then use Back to leads or browser Back in the same tab. The table restores your position and highlights the lead if it still appears in the results.

Infinite scrolling loads the next page automatically as you approach the bottom of the lead list. The initial live page requests up to 30 leads; sparse filtered scans may contain fewer results with another cursor. Loading continues until the API returns no cursor. Load more leads remains available as a keyboard/browser fallback; failures pause automatic loading and show Retry loading leads. Changing filters starts a fresh list. Demo mode uses 96 fictional leads, revealed 30 at a time.

On mobile, New is the primary header action. Export Excel and permitted Import actions are under the three-dot More lead actions button. Search and Filters sit beside the title, so the lead list starts immediately below the header. Small screens shorten action labels, and large mobile counts use compact notation.

Select a filter to edit it. Use × beside a condition to remove it. On desktop, use the arrow keys to highlight a suggestion, Enter to choose it and Escape to discard changes. Type dates as YYYY-MM-DD for Before and After. A search covers lead fields and comments. Choose a column and Contains to search only that field.

Choose Exact match for Enquiry source, Sales stage or an available custom choice field to match a saved choice exactly, including case, spacing and Unicode. Equals continues to ignore case and surrounding spaces. All conditions narrow the accessible list together; filters never expand assignment access.

Configured dates in the lead header appear as day, short month and two-digit year, for example 27 Nov 26.

On phones, tap the envelope beside Edit to compose an email. Send email appears for editable, active leads with an email address when you have Inbox Beta access and the lead allows contact and needs no review.

The lead header shows the company or Individual Customer, phone and any extra values below the name. Admins choose extras in Settings → Leads Management → Lead page header. Select a phone number to open your calling app.

Header phone numbers use the same monospace identifier font as phone fields and remain tappable dial links across personal font choices.

Admins can choose Assigned to and then Unassigned or a named member, including inactive members with assigned leads. Remove the condition to include all permitted assignees. Exports use the applied conditions. Team workload links start with just that member selected.

Visible empty lead fields show N/A. The display preserves numeric zero and an explicit No. A blank Excel cell keeps the saved value on update. For multi-select fields, keep the exported list of quoted choices inside brackets. Enter [] to clear an optional selection.

![Leads: capture, search, filters and editing — synthetic demo only](../site/assets/screenshots/workspace-filters-demo.jpg)

### Questions

**Why does a filter show no results?**

Clear other filters, check spelling and the selected comparison, then confirm the record is within your current assignment scope. Multiple filters narrow the result together.

**Why did my edit fail?**

A newer version may exist, or your access changed. Refresh and reapply the intended change. Do not repeatedly resubmit an outdated version.

**Why does Equals find a row that Exact match does not?**

Equals normalizes text. Exact match requires the same saved case, spaces and Unicode representation. Check the saved value or use Equals when tolerant matching is intended.

## Companies

Members with permission to read leads

1. Open Companies in the Workspace menu. A company appears when an active lead you can access has a company name.

2. Type the start of a company name and press Enter. Use × to remove the prefix. Select a company to open Leads filtered to that organization.

3. Review Leads and Open tasks. A ≥ mark means more leads are available for that company. Choose Load more leads until the mark disappears to see complete counts, contact and owner.

4. Choose Add lead beside a company to open a new enquiry with the company filled in. Enter the enquiry details and save.

Names that differ only in capitalization or surrounding spaces group together. Adding or changing the company on a lead updates its group. Leads with an empty company still appear in Leads.

Contact shows the lead with the most recent recorded call. If there are no calls, it shows the first available name. A dash means the detail is unavailable. Mixed owners means the leads have different assignments, which can include unassigned leads.

Open tasks counts pending work linked to the active leads you can see. Personal reminders are excluded.

The directory follows assigned or all-lead access. Add lead requires permission to create leads. Hiding Company name in Settings hides the directory entries.

![Companies — synthetic demo only](../site/assets/screenshots/workspace-companies-demo.jpg)

### Questions

**How do I add a new company?**

Enter its name on a new or existing lead. The company appears in the directory when that lead is active and within your access.

## Choose and arrange table columns

Everyone with access to the corresponding page

1. Open Leads, Companies or Tasks and select Columns or the hidden column count above the table.

2. Search for a field. Use the eye beside it to show or hide it. Hide all keeps the identity column. Use Show all to restore available fields.

3. Drag a field or use its arrows to reorder it. Turn off Keep visible if you want to move the first column. Apply saves this view in your browser. Cancel discards the draft.

4. Select a heading to sort loaded rows. Drag a divider to resize a column or focus it and use the arrow keys. Double-click or press Enter on the divider to restore its width.

On a small screen, swipe inside the table or use the column arrows. Names stay visible by default.

Reset to default and Apply restores the original layout. Table preferences do not change form fields, exports or anyone else’s view.

![Choose and arrange table columns — synthetic demo only](../site/assets/screenshots/workspace-columns-demo.jpg)

### Questions

**Why is a field missing?**

Check List hidden columns. An administrator may have hidden the field for the entire workspace.

**Does sorting include all matches?**

Sorting applies to loaded rows. Use filters to narrow the results first.

## Full lead page and activity tabs

Members who can read the lead

1. Select a lead from the list to open its full page on desktop or mobile. The URL is /leads/{leadId}. Bookmarks require current workspace access.

2. Select the current sales stage in the Leads table or lead header to open the menu. A checkmark on the right shows the active stage. Choose another stage to update the lead. Use Edit lead to change the assignee when your permissions allow it.

3. Read the horizontal journey. Expand Recorded stage changes for actual recorded transitions. Open Details & qualification when you need the full enquiry context.

4. All opens first with comments, logged calls, lead-linked reminders and tasks together. Choose Comments for notes and imported discussion comments, Calls for call entries only, Tasks for shared lead work, or Review for issues needing attention. All and Comments include the inline Write a comment field. Arrow keys move between tabs; Home/End select the first/last tab. The card grip and move buttons save your Journey, Details and Activity order in this browser.

5. Use Back to leads to return to the list. Filters remain available during the current session; a shared link still requires sign-in and current permission.

Comments includes only note entries, including imported discussion columns. Calls includes only logged calls and their outcomes. All orders loaded entries newest first by their recorded or creation time. Imported comments without a recorded date come after dated entries. Task and reminder cards show the responsible person, status and due date separately. Select the task title for details and available actions. Earlier activity loads more conversations. Load more tasks and reminders adds the next page of linked work. Newly loaded cards appear in timestamp order.

Tasks for this lead is shared with everyone who can read the lead. Each task shows its responsible member. Lead editors add a comment when completing or rescheduling Pending work. They can reopen Completed work with a comment and a future due time. Status filtering and Load more tasks remain available. Personal reminders and notification delivery remain private; shared editors cannot retitle, delete or reassign another recipient’s task.

Review shows contact review/suppression information and automatic follow-ups with Pending, Failed or NeedsReview state in the loaded activity. It is not an approval queue for every company operation. Load earlier activity to inspect older entries; an empty loaded page does not prove all historical work is reviewed. Use the existing reminder card to set a date, retry or dismiss when allowed.

The full-page identity header reads first and last names horizontally. Long names wrap naturally, with company below and the stage control moving below the name in narrow containers.

Under Edit lead, admins with assignment access can choose Assigned to beside Sales stage. Choose Unassigned to remove the owner. Save changes updates all fields together. Changing the owner cancels pending outreach tasks.

At the end of Edit lead, turn on Do not contact, enter the reason and select Save changes. Turning it off allows outreach again. Cancelled tasks stay cancelled.

To archive a lead, open Edit lead, scroll to Archive lead and choose Archive. Confirm to remove the lead from active lists and cancel pending outreach. This discards unsaved edits. Choose Keep lead to return to your draft. Restore the record in Settings under Archived leads.

Mobile typography uses a 28px page-title role, 22px lead identity, 17px body/form text and 15px supporting text at default browser settings. Existing font families are retained. Stage/assignment controls reflow to available width and the journey scrolls horizontally, without widening the document. Browser text preferences and zoom may change the visual sizes.

Log call and Remind me appear once above the tabs. Expanding Details & qualification shows a single labelled Lead information list, including email. Available phone/email links follow contact review and do-not-contact guards.

The lead header groups the person, a small score ring, current sales stage and assignee. It reflows by available content width. The journey is a compact horizontally scrollable path; About this journey and Recorded stage changes expand separately. The ring shows a known score out of 100; a dashed ring means Unscored, which is different from a known zero. Reported risks retain an explicit warning label; a score is not a verified commercial guarantee.

Files is a separate tab for private lead attachments. It is not part of All activity; the Comments, Calls and Tasks tabs provide focused views. Existing Ready files stay with a lead when it is reassigned, while pending uploads are invalidated by assignment changes.

On phones, tap a lead name to open the full record. Swipe within the table to compare other columns.

![Full lead page and activity tabs — synthetic demo only](../site/assets/screenshots/edit-lead-demo.jpg)

### Questions

**Can another person open my bookmarked lead page?**

Only if their current workspace membership and scope allow reading that lead. URLs do not act as access tokens.

**Why are there fewer tasks than I expected?**

The tab shows tasks linked to this lead within your current access, including work assigned to other members. Personal reminders are excluded. Check the status filter and Load more tasks.

## Lead files and attachments

Lead readers; editors for upload and removal

1. Open a lead, choose Files, then select Document, Billing or KYC under File type. Choose Upload file. Images added here stay as attachments. Everyone who can read the lead and its files can read every category. Only upload records appropriate for that audience.

2. Wait for upload progress and File uploaded. A failed upload offers Retry upload or Discard pending upload; Cancel upload stops the transfer. Keep the tab open until completion.

3. Choose Download to save a file to your device. There is no permanent public sharing link. Refresh files retrieves current metadata; Load more files follows the next page.

4. Choose Remove, then Confirm removal. The file becomes unavailable in SalesDrone immediately. Removal has no in-app restore button; underlying Storage cleanup happens later.

Limits: 8 MiB per file and 50 active/pending files per lead. Supported: JPEG, PNG, GIF, WebP, PDF, DOC/DOCX, XLS/XLSX, PPT/PPTX, UTF-8 text and CSV. Executables, HTML and SVG are excluded. File extension, declared type, size and signature are checked. Files are stored, not malware-scanned or sent to AI.

Pending reservations expire after one hour. Cleanup grants an additional hour before deleting expired pending bytes, protecting against late uploads. Explicit removal hides access immediately and waits an hour for physical deletion. Failed cleanup retries.

Existing completed files follow the lead after reassignment. New/current authorized owners may download them; former assigned-only owners lose access. Only the reserving user can finish a pending upload, and assignment changes invalidate it.

Demo uploads stay in page memory and never go to Firebase. Demo photos last until you exit the demo. Other demo attachments clear when you leave Files.

To add or replace a lead photo, select the picture or initials beside the name. Choose Upload photo or Replace photo, select a JPEG, PNG or WebP, check the square preview and choose Save photo. To remove it, open Files and confirm removal of the active lead photo. The lead returns to its illustration or initials. Older uploads remain in Files until removed.

![Lead files and attachments — synthetic demo only](../site/assets/screenshots/lead-files-demo.jpg)

### Questions

**Why did an upload stop after reassignment?**

The API rechecks current membership, assignment and permissions after storing private bytes and before publishing the file. Start a new upload with current access; abandoned bytes are cleaned up.

**Can I share a file URL with another person?**

Downloads require current Google/App Check authorization or an explicitly scoped active Personal Access Token. SalesDrone does not issue a durable public URL.

**Why is Upload file unavailable?**

Your role may be read-only, or a transfer/pending retry is active. Readers can download permitted completed files; editors can upload/remove them.

## Call logs, comments and corrections

Members with activities:write for changes

1. Open a lead and choose Log call. Select the actual outcome, add discussion notes and any supported disposition or follow-up fields, then save.

2. On the full lead page, type directly into Write a comment in All or Comments and choose Post comment. A saved comment appears once in the timeline. If posting fails, your draft stays in place. If the comment was saved but the timeline could not refresh, reload the workspace to see it without posting again.

3. Check notes in Comments and logged calls in Calls; All combines both. The original author or an Admin with current lead access can choose Correct entry; the original revision remains part of the record.

4. Use Earlier activity to retrieve older pages. Imported discussions show their source column; an unknown original conversation date is explicitly described as unknown.

Call outcomes and lead sales stage are different concepts. No answer records an attempt; Qualified describes the relationship’s sales stage. Change the stage only when the underlying relationship warrants it.

Corrections preserve previous revisions and invalidate stale analysis so an old interpretation cannot silently schedule new work. Imported historical discussions do not automatically create fresh callbacks.

Notes can contain customer context; keep them out of support screenshots and public documentation. Application telemetry excludes comment content and task titles.

Inline drafts stay in memory while you switch All, Comments, Calls, Tasks and Review for the same lead. Failed posts retain text; retrying an unchanged uncertain write reuses its original identity. Blank and in-flight posts are disabled. Drafts are cleared when you leave that lead, change account or reload; customer notes are not stored in browser storage.

Activity cards use a compact reading hierarchy: 15px entry titles and desktop comment text, 16px comment text on narrow/touch layouts, and 13px timestamps. Padding and spacing are reduced without clipping notes or hiding earlier activity. Newlines and full text are preserved. The same sizes apply in Book mode and every chosen interface font.

### Questions

**Can I delete the old wording by correcting a comment?**

Corrections keep revision history. They are not a permanent erasure mechanism.

**Does importing a discussion mean the call happened on import day?**

No. Import time is not the original discussion time. Unknown historical dates remain unknown.

## Automatic reminders from notes

Members with eligible notes and task permission

1. Check Settings > your follow-up preferences, including automatic reminders, timezone, default time and next-week interpretation.

2. Add a new call comment or note that contains a clear future action and date. Save it and look for Checking for a follow-up in the timeline.

3. After the background worker runs, inspect the outcome. A scheduled card shows the interpreted date and timezone. Confirm the intended time before relying on it.

4. Use Edit or Undo on a scheduled result, Set date manually when timing is unclear, Retry after an analysis failure, or Dismiss to stop that suggestion.

Gemini extracts a proposed follow-up in the background. A scheduled task uses the same ownership, delivery, suppression and version rules as a manual task. Ambiguous instructions can require review instead of creating a task.

The worker runs approximately once per minute; provider latency and retries add time. Imported historical notes are excluded from silently generating fresh work. Manual follow-ups specified with the originating action should not be duplicated.

Notes are untrusted content, not instructions to change application policy. Automatic reminders never override do-not-contact, inactive membership, current ownership, task completion/deletion or scope restrictions.

### Questions

**I wrote “follow up soon”; why is there no task?**

The timing may be ambiguous. Open Review and use Set date manually, or add a clear future date/time. Also check that automatic reminders are enabled.

**A reminder was scheduled at the wrong time. What now?**

Use Edit on the card or edit the task. Check your timezone and default-time preferences. Undo dismisses the automatic result when allowed.

## Tasks, reminders and completion

Members with current lead access; personal reminder recipients

1. Open Tasks to review shared lead work within your current lead access and your own private personal reminders. Pending, Completed and Cancelled filter the same scope.

2. Use the Lead column to open the linked lead page. On narrower panels the same link appears with the responsible person beneath the task title. Personal reminders have no linked lead.

3. For a Pending task choose Reschedule directly on its row, enter the new date and time, and save. Completed or cancelled tasks do not offer this action.

4. Select a task title for details. Lead editors can complete or reschedule Pending lead work. The Actions menu exposes only permitted actions: title edits, deletion and cancellation require recipient ownership and task-write access.

5. Delete only when the task is no longer needed. The application uses soft deletion and prevents old scheduled jobs from reviving the task.

6. On desktop, select Pending, Completed or Cancelled above the task list. Search by task title, lead or responsible person within the loaded tasks. Use Load more to extend the search when available. Select Calendar to see upcoming dates. Month view previews two tasks per day. Select a date to review all loaded tasks for it. Choose Add reminder and enter a due date and time. On a phone, use the Status chip to change lists. The list updates immediately. This leaves the tasks themselves unchanged. The loaded count describes the rows currently loaded, and the list header shows the display timezone. On the full lead page the Tasks tab narrows shared work to that lead.

Times are stored as instants with IANA timezone context. Invalid or ambiguous local times, including daylight-saving edge cases, may need correction. The form tells you which timezone it uses.

Each edit changes the task version and invalidates old delivery work. A due task may create an inbox notification and send to eligible registered devices. A task being due does not guarantee an operating-system banner appears immediately.

Lead-linked outreach can be cancelled or suppressed by reassignment, review, do-not-contact, archiving or lost access. A private reminder is not a shared team assignment.

Rows show the responsible member and linked lead. Current lead editors can complete or reschedule another member’s Pending lead task. Readers see the work without those controls. Editing titles, deleting or cancelling work remains recipient-only with task-write access. Notification delivery stays with the original responsible member. An empty page can still offer Load more because inaccessible work is filtered server-side.

![Tasks, reminders and completion — synthetic demo only](../site/assets/screenshots/workspace-tasks-demo.jpg)

### Questions

**Why did a task disappear after reassignment?**

Reassignment cancels pending lead outreach to prevent contacting the lead under an outdated owner. The new owner should set the next reminder.

**Can an administrator edit my reminders?**

Personal reminders remain recipient-private. Lead-linked tasks are shared with current lead readers; current lead editors can complete/reschedule Pending work. Administrator status does not grant another recipient’s title-edit or deletion rights.

## Calendar

Members with access to workspace tasks and their own reminders

1. Choose Calendar beside Tasks. On phones it starts in Day view. Wider screens start in Week view.

2. Choose Day, Week, Month or Agenda. Use Today, the arrows or Jump to date to move through your schedule. Switching views keeps the selected date.

3. Use Task status to see Pending, Completed or Cancelled work. Tap a task for details and the actions allowed by your existing permissions.

4. Use Download .ics for a snapshot of your own upcoming pending assignments and reminders. Import it into the calendar app you use.

Calendar uses the timezone saved in your profile. On narrow screens, Week shows the seven dates above the selected day’s timeline. In Month, select a date to see its tasks. Agenda groups tasks by due date.

A download includes generic event titles and the due times of eligible tasks assigned to you in the next 30 days. Downloading does not subscribe your calendar to later edits.

When Subscribe says “Subscriptions are paused”, use Download .ics instead. Links cannot refresh while paused. If you already have a link, you can still revoke it. When available, choose Subscribe → Create private link → Copy private link. In Google Calendar on the web choose Other calendars → + → From URL. In Apple Calendar on Mac choose File → New Calendar Subscription. In Outlook on the web choose Add calendar → Subscribe from web.

Keep the link private. Replace link stops the old address and gives you a new one. Revoke stops future downloads. Remove the old subscription or imported copy in your calendar app too. It may retain earlier events. Your app controls refresh timing and alerts. For time-sensitive changes, check SalesDrone directly.

![Calendar — synthetic demo only](../site/assets/screenshots/calendar-week-demo.jpg)

### Questions

**Why is a shared task visible here but missing from my download?**

Calendar shows shared work on leads you can read. Downloads include only your own eligible assignments and personal reminders.

**Why does Load more appear on an empty page?**

The API filters tasks by access before showing them. Additional pages can still contain visible work.

## Profile activity and streaks

Members reviewing their own SalesDrone activity

1. Open Settings, choose Personal and select Profile.

2. Check your current streak and personal best, then choose a day to see how many qualifying actions you recorded.

3. Use arrow keys to move between dates when a day is focused.

A day counts once toward a streak, even when you record multiple lead calls or complete multiple shared tasks. Your current streak stays active through today if you worked yesterday.

SalesDrone starts counting at rollout. The grid uses your personal activity and does not include tasks completed by other members or private reminders.

![Profile activity and streaks — synthetic demo only](../site/assets/screenshots/profile-activity-desktop-demo.jpg)

### Questions

**What happens when I change my timezone?**

Earlier activity keeps the day it was recorded on. New actions use your updated timezone.

## Inbox and push notifications

Each signed-in member on each device

1. Click the bell to open the notification overlay without leaving your current work. Open an entry to follow its lead/task link when still accessible.

2. Use the read/unread controls to organize the inbox. An unread badge indicates unread entries; reading does not complete the linked task.

3. In Settings > Notifications choose Enable notifications and allow the browser prompt. Use Send test to check device registration.

4. Test a near-future reminder with another tab active. Repeat device setup in each browser/profile where alerts are needed.

Lead creation/assignment alerts are routed to the eligible assigned person. Reminder delivery is private to the recipient. Browser push permission, device registration, membership and current domain access all matter.

Push previews are intentionally generic and do not include lead notes or private customer details. A notification link checks current access again; a stale notification cannot grant access to a reassigned lead.

Operating-system focus modes, browser background restrictions and denied site permissions may prevent banners even when the inbox has an entry. Inbox read state and OS banner visibility are different things.

### Questions

**The app says notifications are ready but I saw no banner.**

Check browser site permissions, operating-system notification settings and focus mode. Run Send test, then inspect the inbox separately.

**Does marking unread resend push?**

No. Read/unread organizes the inbox; it does not recreate reminder delivery.

## Excel and CSV import

Members with optional import permissions and import-capable administrators

1. For daily Excel edits, open Leads, apply your filters and choose Export Excel. Include Sales stage and the fields you want to update. In Excel, edit the Leads sheet. Keep SalesDrone lead ID and SalesDrone version with each row when sorting or copying.

2. Open Import enquiries and choose Choose a workbook. The step bar tracks your progress. A recognized SalesDrone export opens in Review updates. For a third-party file, select its header and map the columns under Match your columns. Update this workbook on an earlier completed import reuses the earlier comparison.

3. Check the Sales stage column in the preview. Current stages match even with differences in capitalization or spacing. Under Match sales stages, choose what each unfamiliar workbook value means. For example, choose Supplied for a workbook value of Delivered if your team uses Supplied for that outcome.

4. Review Additional workbook fields. Every populated unmatched column is selected as a reusable text field by default. Rename if needed or explicitly exclude a column. Admins choose Create / reuse fields & validate; other importers must ask an Admin for setup or map/exclude those columns.

5. In Map existing statuses, Enquiry status is the default destination. Map statuses to lists all compatible active category and custom text/dropdown fields, including fields already mapped to workbook columns. Hidden or retired fields are excluded. Keep original text only applies no extra mapping.

6. Validate records. Inspect the worksheet row, field and reason for each problem. Fix the source cells before retrying. A normalized phone match takes priority over a name or email. A different phone can identify a new enquiry. Keep the exported ID and version to update an existing number.

7. Choose Approve clear proposals for unambiguous changes. Compare selected lead resolves a match first; then review its fields. Conflict fields start unchecked, keeping the database value unless you explicitly choose the workbook value.

8. Skip rows you do not want to process, or explicitly clear mapped optional values. Apply reviewed changes starts bounded, versioned commits. A blocked job requires Refresh remaining matches and another review.

9. Choose View history to find a saved job, then View import to reopen progress from any browser. Authorized collaborators can resume; current lead scope still applies. Admins can delete retained import details without deleting already saved leads.

SalesDrone reports identify the target by its exported ID. When the saved version still matches, clean field edits can be approved together. A later edit sends differences to review. An unknown or inaccessible ID cannot create a new lead. External sheets default to skipping duplicate contacts and allow a separate review-updates mode.

Numbered comments, assignment and recorded activity columns are for reference on a SalesDrone export. Edit recorded notes in the lead timeline. An empty spreadsheet cell preserves the saved value. On screen N/A means that no value has been recorded.

A linked source comparison checks the prior imported value, current database value and incoming value. Unchanged workbook cells preserve team edits. Different edits in both places are conflicts. Older imports without a source baseline require an initial explicit comparison.

Blank or unmapped cells leave existing values unchanged. Optional clearing is explicit. Assignment, archive, do-not-contact, review flags and workflow state are not reset by missing columns. Rows omitted from a later workbook are not deleted.

Each nonblank selected discussion cell remains a distinct historical note. Accepted corrections retain prior revisions; re-importing unchanged cells does not repeat them. Renamed/ambiguous comment columns and reminder-linked discussion corrections need explicit review; imported history does not schedule new outreach.

Parsed rows, results and source values are retained until an Admin deletes details. Original workbook files are not stored. Deletion also clears the dataset’s source comparison baselines, so later uploads may need a new manual comparison; saved leads, discussions and summary audit history remain.

View history requires imports:read. imports:write allows planning/review/execution; imports:share adds shared jobs. Lead create/edit capabilities and assigned/all policy still apply. Non-admin import permissions are opt-in in People & access.

Download results produces a local JSON report with permitted row details, provided workspace exports are enabled. History is not a substitute for authorization; changing roles or assignments can redact results or block the next chunk.

Preview validity is one day before the first commit; Refresh remaining matches renews a preview. Active partial imports remain resumable. Per-route import write limits are 180 requests per minute; a rate-limit error retains progress for a later resume. Use up to 5,000 populated rows, a file of up to 10 MB and up to 6 MiB of parsed data. External sheets allow 40 source columns.

Text fields preserve leading zeros and codes. Repeat uploads reuse existing field IDs. Selected comment columns remain historical notes; uncheck one to import it as a field instead. Empty columns are skipped and duplicate/blank headers have positional names. Field setup is a workspace change before preview, so those fields remain even if the import is cancelled. Limits for external workbooks are 40 workbook columns and 30 active custom fields; limit/conflict failures stop setup without dropping columns. When Sales stage is hidden, Enquiry status is retained without a stage mapping.

Recheck positional field names when duplicate or unnamed headers move in a revised workbook. Positional defaults cannot establish which old column a moved blank header represents.

If a destination already uses a workbook column, Review existing column focuses its mapping. Remap that column elsewhere or choose Not mapped. Otherwise unused populated data appears in Additional workbook fields: retain it under a reviewed field name or explicitly exclude it. An additional field cannot reuse the status destination. Original workbook statuses remain in authorized import history; server overwrite guards and prepared jobs keep their existing contracts.

If an import says lead-data cleanup is still running, wait for Settings → Lead data management to show Completed, then retry. This temporary pause prevents newly imported records being deleted by cleanup; keep the same workbook/mapping or resume the existing job. Retry guidance does not promise completion within a minute.

![Excel and CSV import — synthetic demo only](../site/assets/screenshots/import-workbook-update-demo.jpg)

### Questions

**Can I update only a sales stage?**

Yes. Export Sales stage, edit the first worksheet and keep both SalesDrone identity columns. Validate, review and apply. Missing columns and blank cells leave other lead details alone.

**Will the revised workbook overwrite a teammate’s edits?**

Unchanged source cells preserve team edits. Conflicting field changes require your choice, and a record changed after review blocks the chunk until you refresh and review again.

**Why can I see a job but not some row details?**

Shared-import access and lead access are separate. Rows outside your effective scope are redacted. An Admin must grant the appropriate scope or assignment before you can inspect or update them.

**Can I update an old import?**

Select its completed job from history. If its source comparison values were never recorded or have been deleted, the first comparison needs explicit review. If both name and phone changed, map a stable lead ID or manually select the intended accessible lead.

**Can I stop and return later?**

Yes. The server retains the job and reviewed rows. Reopen it from history and resume. Version checks prevent two collaborators from applying the same stale chunk. Already committed rows are retained if later work blocks.

**Why is validation disabled after I choose a status destination?**

Resolve the displayed column conflict first. A separate column and status values cannot fill the same field. Use the review button to reach the existing mapping or additional-field name. Other importers can map existing fields or explicitly exclude columns; only Admins create new fields.

## Filtered Excel reports

Members, when exports are enabled

1. Apply the desired search and column filters on Leads. Search covers accessible fields and recorded comments by default. Verify the visible matches before opening Export Excel. The workbook adds Comment 1, Comment 2 and further columns to the Leads sheet unless you clear that option. Notes are oldest first within each lead row.

2. Choose the supported columns for the report, start export and wait for the paginated data retrieval and workbook generation.

3. Cancel if you selected the wrong filter or columns. Download the completed workbook and handle it as private company data.

4. Admins can turn off all lead exports in Settings > Workspace > Reports & lead access. To allow only selected members, turn off Export leads by default in Leads Management > Feature access. In Workspace > People & access, open Edit access for each selected member and set Export leads to Allow.

An export follows the active filters and current authorization; it is not an unrestricted database download. The server rechecks current access while report pages are read. Policy/account changes cancel pending work.

Workbook generation runs in a browser worker. Large result sets are bounded by the reports API; completion time depends on result size and the device. The export does not reveal private task data or another member’s inbox.

Exporting a sheet does not create a live two-way Excel connection. Later edits in the workbook do not update SalesDrone unless entered or imported through an authorized workflow.

### Questions

**Why is Export Excel unavailable?**

Exports may be disabled by the administrator, your identity may lack permission, or the workspace may still be loading.

**Will filtering by a city export every lead in that city?**

Only matching leads you are currently allowed to read, within supported report limits.

## AvinyaIntelligence and lead scoring

Members; configuration requires administrator

1. Open a lead’s Lead details & score section and read its score, evidence coverage and factor breakdown together.

2. Use refresh scoring when permitted and needed. Add factual business context through comments; do not invent evidence to raise a score.

3. Administrators configure Fit, Intent and Red-flag factors, weights and activation under Settings > AvinyaIntelligence > Lead scoring.

4. Customize insight instructions and manual/automatic mode under the Insights child section. Leave instructions blank to use the application default.

Fit factors include business/account profile, project capacity, geography, commercial credit and licensing. Intent can include bids, RFQs, samples, credit applications and inbound urgency. Red flags include uneconomic delivery distance, reported payment risk, unsuitable small volume and disputes.

Evidence extraction uses reported information, while score calculation is deterministic from configured factors. Unknown facts are not automatically negative. Scores help prioritize sales work and do not independently verify credit, licensing, distance or safety claims.

Configuration changes can cause background refresh work. A model response is not a source of truth about a prospect’s creditworthiness or commercial eligibility. Review evidence and use professional judgement.

### Questions

**Is a high score proof the lead will buy?**

No. It is a prioritization signal based on reported evidence and configured factors.

**Can we adapt factors to another business?**

Administrators can adjust the supported factors and weights. Document what each factor means so the team interprets scores consistently.

## Settings: complete control reference

Personal controls for members; workspace controls for administrators

1. Open Settings and search by name or browse the available categories. Desktop shows a category rail. On a phone, open a setting and use its back link to return to the category.

2. Under Leads Management, choose Field definitions, Field order, Lead page header or Choice lists. Use the arrows to arrange the selected header fields and check the fictional preview before saving.

3. Change personal preferences only for your account. Review the scope of a workspace setting before saving, because it can change other members’ workflow.

4. Open the complete Settings reference from this handbook for each control’s default, scope, permission, API, effect, example and limitation.

Profile and appearance cover identity display, theme and timezone. Follow-up preferences control automatic reminder behavior, default time, next-week interpretation and weekend movement. Notifications manages browser device registration and tests.

Field definitions includes editable built-in labels, delete/restore icons for standard-field visibility, adding custom fields with stable IDs and types, and editing/retiring existing definitions. New manual enquiries require a phone number and enquiry date. Customer name is optional. Product allows several choices when you create or edit a lead. Existing choices carry over. Replace one dropdown choice per save to rename it across current and archived records. For Product you can also use Rename a saved choice. Retire a choice separately if you just want to stop offering it.

Reports & lead access controls exports and assigned-only visibility for non-admins. People & access manages members, invitations, role/capability and assignment scope. Developer settings manages scoped Personal Access Tokens. About describes the product and version.

The linked Settings reference is the authoritative per-control checklist. This chapter explains navigation; it does not replace that detailed reference.

The top-right theme switch shows sun and moon icons with a solid indicator on the active mode. It remains keyboard-accessible and removes animation when your device requests reduced motion. Book mode is available from v1.6.3 in Appearance & time; save the personal preference to apply it.

On phones, the Sales stage control is beside the assignment summary under the lead name. Use Edit lead to change the assignee.

![Settings: complete control reference — synthetic demo only](../site/assets/screenshots/product-choice-rename-demo.jpg)

### Questions

**Can I rename a built-in field?**

Use Leads Management > Field definitions. A label change does not rename its stable API key, so integrations keep using the documented schema.

**Can I remove a field without losing historical data?**

Use the delete icon in Leads Management > Field definitions. Standard fields can be restored with the restore icon; saved values remain intact. Customer name is optional. Manual enquiries require an enquiry date and a phone number. In Leads Management, open Field order to arrange visible built-in and custom fields across forms, the Leads worksheet and Excel. Open Lead page header to choose and order up to six fields to show under a lead’s name. Fields appear when they have a value.

## Book mode: a quieter reading workspace

Every active member; personal preference

1. Open Settings > Personal > Appearance & time, or find it with Search settings.

2. Enable Book mode and select Save changes. The workspace uses bound paper pages, tabbed navigation and handwriting throughout the UI, with monospace phone numbers.

3. Choose Light, Dark or System as usual. The top-right light/dark control changes day/night while preserving Book mode.

4. Return to Appearance & time, disable Book mode and save to restore the standard workspace.

The mode applies across dashboard, leads, tasks, forms, notifications and settings. Headings use Caveat, and navigation, forms, tables and chart labels use Patrick Hand or Caveat according to role. Phone numbers remain monospace. In Leads, scroll or swipe on the sheet or use Previous and Next to turn the page. Use the Left or Right arrow, Page Up or Page Down when the sheet has keyboard focus. Only the current sheet turns. The toolbar, heading, filters and page controls stay in place. Dashboard also has Snapshot, Pipeline, Activity and Follow-ups sheets with the same controls. Page turns respect reduced motion. In Leads, select Load more leads to extend the index.

The saved preference belongs to your account, not the team. Existing clients that omit bookMode preserve the stored value. Demo/guest changes use a guarded local fallback; a live account uses its own server preference, default off.

This is a visual reading style. It does not add offline access, physical e-ink behaviour or a separate read-only view. You can continue editing and following up on leads. Reduced motion disables the theme indicator transition.

Book mode uses larger handwriting for body text and labels. On phones the binding narrows and navigation remains accessible from the bottom tabs.

![Book mode: a quieter reading workspace — synthetic demo only](../site/assets/screenshots/book-dashboard-demo.jpg)

### Questions

**Does switching to dark mode turn Book mode off?**

No. They are independent; dark Book mode uses charcoal paper and warm ink.

**Will this change my colleagues’ screens?**

No. Book mode is a personal preference.

**Why did the style not change after selecting it?**

Save preferences to apply it. If saving fails, the previous saved style remains in use; check the error and retry.

## People, permissions and assignment

Administrators

1. Open Settings > Workspace > People & access. Invite or approve the intended Google account; verify its email carefully.

2. Set the role, capabilities and supported lead scope appropriate to the person’s work. Review active status and current ownership before granting access.

3. For an export exception, choose Edit access next to a member. Set Export leads to Use workspace default, Allow or Block, then save. Allow Excel reports must be enabled in Reports & lead access, and the member’s lead visibility still applies.

4. Open Edit lead and change Assigned to when you have assignment access. The recipient receives an eligible assignment notification; pending old-owner outreach is cancelled.

5. Deactivate or adjust membership when responsibility changes. Recheck access with the affected user rather than assuming a cached page reflects current permission.

The two bootstrap administrator identities remain protected. Routine sign-in does not approve membership. Server policy is authoritative for every read, write, inference input and export; hiding a button alone is not an access boundary.

Role labels and capabilities are related but not interchangeable. Personal reminders and notification delivery remain private; lead-linked tasks follow current lead access. Assigned-only policy can further restrict non-admin lead access even when other capabilities are present.

Only grant access needed for the person’s responsibility. Do not share Google sessions or personal API tokens across employees.

![People, permissions and assignment — synthetic demo only](../site/assets/screenshots/people-export-guide.jpg)

### Questions

**Why can a member view but not edit a lead?**

Read access and editing capability are separate. Check both membership scope and the specific write permission.

**Does assigning a lead transfer existing private reminders?**

No. Old pending outreach is cancelled and the new owner sets the next appropriate reminder.

## Developer settings and API integration

Administrators creating scoped tokens

1. Open Settings > Developer settings > Personal Access Tokens. Choose a descriptive name, expiration and only the needed scopes.

2. Generate the token and copy the secret once into a secure server-side secret store. The application cannot show the original secret again.

3. Open the Swagger portal at the hosted /api/docs URL. Read the versioned request/response schemas and authorization requirements before sending a request.

4. Use Authorization: Bearer <token> from your integration. Follow cursor pagination, validation errors and expected-version requirements. Revoke unused or exposed tokens immediately.

The API supports documented reads and writes for leads, activities, tasks and other permitted resources. It does not offer arbitrary Firestore access. Archive and soft delete have explicit semantics; they are not equivalent to permanent erasure.

Token routes enforce supported scopes and the owner’s current active administrator membership. Expired or revoked tokens stop working. Compound operations can need more than one scope. Check the Swagger contract rather than inferring an endpoint from the UI.

Never put a token in a public repository, browser URL, client-side JavaScript, screenshot or support ticket. Browser sign-in/App Check and Personal Access Tokens are separate authentication paths.

### Questions

**Why does my token get 403?**

Check its scopes, expiration, revocation and the token owner’s current administrator membership. A valid secret does not bypass domain policy.

**Can an integration permanently delete leads?**

The documented lead removal workflow is archive. Use the published contract; do not assume a DELETE endpoint exists for every resource.

## Background services, privacy and operational limits

Administrators and integration maintainers

1. For a delayed automatic follow-up, check its timeline state first. For a missing banner, check the inbox and device test separately.

2. For an edit conflict, reload the latest record before trying again. For a forbidden operation, check current membership and scope.

3. When reporting an issue, include app version, action, approximate time/timezone and exact non-sensitive error text. Redact customer names, emails, notes and tokens.

4. Use the technical and API guides for development details. The public handbook describes product behavior; it does not expose infrastructure credentials or operational customer records.

The api Cloud Function serves versioned HTTP requests with authentication and domain policy. Browser clients do not directly read Firestore; client rules deny direct access. Firebase Hosting serves the application and Swagger assets; Google Firebase Auth verifies identity.

The reminders worker checks due versioned delivery work and sends eligible private inbox/push notifications. analyzeNotes interprets new eligible comments with Gemini. leadIntelligence refreshes lead evidence/scoring. exportTelemetry exports safe committed event outboxes. The scheduled workers normally run every minute; this is not an exact real-time delivery promise.

Dynatrace receives browser RUM with the approved member-email user tag and safe backend metrics, traces, logs and committed events. Backend actors remain pseudonymous and customer notes, task titles, tokens and replay recordings are excluded. Deployment events contain release version and commit. HTTP ingestion acceptance does not by itself prove tenant searchability.

When offline, treat data as potentially stale. This app is not an offline-first CRM or a full telephony platform. Reconnect and refresh before relying on a change. Browser/device limitations can affect notification delivery.

### Questions

**Where do I find the current app version?**

Open your account menu or About SalesDrone. The API contract has its own version shown in Swagger.

**Does a successful push test prove every reminder will arrive?**

No. It proves the current test path worked. Future delivery still checks task state, assignment, membership, suppression and device availability.

**What should I do if AI is unavailable?**

Keep using manual tasks, notes and filters. Review failed analysis cards and retry when available; do not duplicate a task blindly.

## Settings audit trail and delivery

Members saving settings; authorized operators investigating delivery

1. Save personal or administrator settings normally. Existing permissions and version/conflict checks still apply.

2. Successful net changes produce a server-side audit with actor, timestamp, action and changed control keys. Unchanged or failed/denied saves do not create a setting-change event.

3. The same transaction queues the safe settings audit event for Dynatrace. The exporter retries transient failures independently of your saved setting.

4. Authorized operators can inspect audit/outbox metadata and Dynatrace events/logs. There is no new in-app audit browser or token scope.

Coverage includes appearance/Book mode/timezone, reminders, reports/access, fields/dropdowns, AI configuration, people/invitations, tokens and device registration. Exported actor/subject and custom definition IDs are hashed; changed values, prompts, labels and credentials are excluded.

A large edit can create several bounded event chunks under one audit ID. Deduplicate event.id and count audit.id appropriately; events and delivery logs are not independent user saves.

Demo/guest edits, read-only profile controls, OS permissions and local sidebar preferences are not live server settings changes. Send test retains action telemetry. Transport acceptance does not prove tenant searchability.

### Questions

**Does an exporter failure undo my saved setting?**

No. The local audit and event queue commit with the setting. Delivery is retried or retained for operator repair.

**Can my API token download all audit logs?**

No audit endpoint or Personal Access Token scope is introduced. Server/operator authorization remains required.

## Screen layouts, typography and accessibility

Everyone

1. Resize or rotate your window: charts and forms adapt to available content width, while main content has a bounded reading width on large screens.

2. At medium widths, use the navigation rail. In short windows, scroll the sidebar to reach your profile.

3. Use browser zoom or your browser default-text preference as needed. The application keeps native zoom available; there is no separate in-app text-size setting.

4. To choose your own font, open Settings > Appearance & time > Interface font. Select Standard, Inter, Source Sans 3 or Lora, inspect the sample and save. This changes only your own interface.

Body and editable text use a 16px default, with 14px supporting text, 13px desktop table data and 12px metadata. Phone tables keep the identity visible while other fields scroll. Standard font families are unchanged. Book mode uses its own handwriting. Sizes scale with browser text preferences.

A lead opens its dedicated page on desktop and mobile. The lead table, journey and activity tabs can scroll within their own sections.

Dialogs and Settings forms select columns by their own available width. Dashboard labels remain readable independently of chart geometry. Keyboard focus, reduced motion and 44px control targets remain available.

Standard uses Astryx Neutral’s Figtree typeface for headings and text. Inter, Source Sans 3 and Open Sans also style controls. Serif and handwritten options style notes and messages while navigation and controls keep Figtree. Book mode uses its own handwriting and restores your saved selection when turned off. Branding, phone numbers and technical code are protected. Unsupported characters use system fallbacks.

Settings > Appearance & time > Display zoom offers 85%, 90%, 100%, 110% or 125%. Save changes applies it on phones, tablets and desktops. Touch targets stay usable when making the content smaller. Browser and pinch zoom remain available; choose 100% to reset. This is personal and does not change permissions or lead data.

Phone screens use a compact 56px header and 64px bottom navigation at 100% zoom, plus device safe-area padding. The workspace header has no Avinya logo beside the theme control. The sign-in landing page shows SalesDrone branding and the theme control; sidebar attribution remains. Larger saved zoom can increase control size.

### Questions

**Does changing window size change permissions?**

No. Layout never grants access or changes assigned-lead scope, API permissions or report filters.

**Does the design follow Material 3?**

Yes. SalesDrone 2 uses Material 3 colour roles, responsive navigation, filled forms and accessible states with existing font preferences. It is a web adaptation; browser testing does not certify physical devices or native platform behavior.

## Archives: retained leads

Members with lead-reading permission, within their current scope

1. Open a lead and use Archive to remove it from the active pipeline. Pending reminders for that lead are cancelled.

2. Open Settings > Archives to view archived names, company, stage and contact details.

3. Choose Load more archived leads for the next page, or Refresh archives to reload the list. View lead record opens without restoring. If you can edit the lead, Restore lead returns it to the active list after confirmation; cancelled outreach stays cancelled and suppression remains active.

Archive keeps the lead and its history; it is not permanent deletion. The archive list enforces the same assigned-lead restrictions as the active list.

New archives retain their archive date. Historical archives without that field show Date not recorded. No date is inferred from the last edit.

The demo retains archived fictional records in memory until reset or exit; it never contacts the live API.

![Archives: retained leads — synthetic demo only](../site/assets/screenshots/archives-demo.jpg)

### Questions

**Why is an archived lead missing?**

Your current assigned-lead scope or permissions may exclude it. Refresh the list; ask an administrator about access.

**Does viewing an archive restart reminders?**

No. Viewing does not change archive state or restart cancelled reminders.

## Lead data management: start a fresh pipeline

Active Google-signed-in administrators only

1. Export what you need before clearing; Excel reports are not full backups of files and history.

2. Open Settings > Lead data management and select Review clearing all leads. Review total and archived counts.

3. Type DELETE ALL LEADS exactly, acknowledge the impact on everyone, then select Permanently clear lead data. Cancel closes the review without changing data.

4. Watch cleanup status. It waits five minutes for in-flight work and then runs background batches. You can leave the page and return; the browser is not the cleanup engine.

5. If cleanup is Blocked, fix the service/storage problem, refresh status and Retry cleanup. Once Completed, create or import new leads.

This permanently removes every active/archived lead, conversations/revisions, stage history, scores, note analysis, lead-related tasks/delivery receipts, private files (including orphaned objects under the fixed lead-file prefix), import jobs/chunks, duplicate-contact keys, lead notifications and member insight caches.

Users, role/permission grants, protected admins, tokens, devices, workspace/field/scoring/AI configuration, personal preferences and reminders not attached to a lead are retained. Security audit, reset progress and telemetry delivery records are retained. Existing idempotent API receipts are redacted; old retries return RESET_REQUEST_EXPIRED instead of recreating cleared data.

The preview counts are approximate and expire after ten minutes. The operation also deletes leads added between review and confirmation. After acceptance it cannot be cancelled or undone in SalesDrone. Provider backups/soft-delete retention follow provider policy and are not erased by this control.

Demo users cannot start a live reset. The clearly labelled fictional Admin preview only demonstrates status using stubbed requests.

![Lead data management: start a fresh pipeline — synthetic demo only](../site/assets/screenshots/lead-data-reset-demo.jpg)

### Questions

**Can an integration token clear lead data?**

No. Reset APIs require an active Admin using verified Google sign-in and App Check.

**What happens if I close the tab or a cleanup request fails?**

Accepted work continues in the scheduled worker. Refresh status before starting anything else; a stable idempotency key makes an uncertain start retry-safe. A storage failure leaves cleanup paused until an Admin retries.

**Will my users or workspace settings disappear?**

No. Reset is limited to lead data and its related operational records; workspace configuration and people are retained.

## Lead Hygiene

Admins and explicitly granted members within current lead scope

1. Open Lead Hygiene from navigation. Admins have access by default; members need explicit grants.

2. Set Include archived leads beside Run scan when needed, then run the scan. Work continues in resumable pages; reopen the report from Previous reports.

3. Review shared phone/email groups and field issues. Open matching leads to compare enquiries; a shared contact does not prove duplication.

4. If configured, review archive candidates in the existing lead workflow. Scanning never archives or deletes leads.

5. Optionally summarize findings with AI. Admins can delete a report and its retained evidence without deleting leads.

Reports cover the full accessible active lead list rather than a dashboard sample. Contact-group members have separate pagination.

Lead, note, field, permission or reporting-rule changes can make a report stale. Run a fresh scan; stale results are hidden rather than exposed with old access.

Archive review needs configured stages, inactivity threshold, actual recorded last contact and no pending task. Other members’ task contents are never displayed.

Reports remain private to their creator and retained until explicitly deleted. Reset clears derived research data.

![Lead Hygiene — synthetic demo only](../site/assets/screenshots/hygiene-demo.jpg)

### Questions

**Why is the scan stale?**

The source data, settings or your access changed. Run a new scan under current permissions.

**Will Hygiene delete duplicate leads?**

No. It shows review evidence; it never merges, archives, repairs indexes or deletes leads automatically.

## Lead Assistant

Admins and explicitly granted members within current lead scope

1. Open Lead Assistant and ask in the dedicated conversation page. Members need the Assistant grant. History opens from the header.

2. Ask for matching leads, custom-field counts, calls next week, monthly conversions or patterns in failed-lead notes. Approval questions use actual configured fields and values.

3. Read the concise answer, then open Answer details for scope, dates and supporting context or Sources for cited records. Missing historical conversion dates remain unknown.

4. Admins configure stage meanings and optionally enable the knowledge index under Settings → AvinyaIntelligence → Lead research.

5. Open prior chats from history or delete your own chat. History remains until deletion, subject to current source access.

6. Ask compound lead questions such as how many leads you have and how many are closed. The Assistant combines results into one reply; exact counts follow your access and configured stage meanings. Missing setup or incomplete data is still explained.

The Assistant answers only about workspace leads. It cannot browse the web, reveal secrets, run code, contact people or change records.

Counts use complete deterministic scans. Note insights use bounded retrieval with permission filters, source revision checks and exact quoted evidence, not a full-database prompt.

Calendar months run from the first day to the first day of the next month, end exclusive, in the configured timezone. Each lead counts at most once per requested month when a recorded transition enters a converted group from outside it.

Conversion answers are observed history, not complete historical totals: spreadsheet imports may lack transition dates. Current failed counts differ from historical became-failed counts. Unsupported filters, rankings, unavailable business meanings and missing event dates require clarification.

Indexing is disabled by default and managed in Settings; counts and structured lists work without it. Note themes represent retrieved evidence, not proven causes. Calls next week require task access and use only your own eligible Pending outreach reminders, with each lead counted once. Use View matching leads to page through results; Stop prevents pending answer publication.

The Assistant can also count, filter and list shared lead tasks, recorded notes and calls, stage changes, permitted import summaries, your Hygiene reports, Ready file metadata and current scores. Your existing access applies to every source. Personal reminders, private chats, credentials and account data are excluded. File contents and original workbooks are not searched. Large scans stop at 25,000 source records and say when counts are partial.

![Lead Assistant — synthetic demo only](../site/assets/screenshots/assistant-demo.jpg)

### Questions

**Why does it show Setup required?**

An Admin must configure outcome-stage meanings; SalesDrone does not infer them from names such as Won or Lost.

**Why did an earlier answer become stale?**

Current source/settings access is authoritative. Ask again after data or permissions change.

**Can another Admin read my chats?**

The app’s conversation APIs expose only your own chats. Admin status alone does not grant another person’s chat history.

## Email updates and task digests

Workspace members and administrators

1. Open Settings > Personal > Email preferences. Turn off any lead, shared-task or release updates you don’t want.

2. Daily and weekly digests are on by default. Change the time or turn either digest off, then save. Turn on AvinyaIntelligence takeaways if you have access and want a highlighted priority.

3. Admins configure delivery under Settings > Workspace > Email notifications. Use Template preview to review a sample and Delivery history to check a test.

4. Open a message’s main link, then sign in with your approved Google account to see the linked work.

5. Admins can open Email in the production Inbox Beta pilot. An Admin can grant access to active members from Inbox Beta settings. Reload the page after an access change. Open Email to send or reply to a lead, or open a linked conversation from the lead’s All timeline. Expand earlier messages as needed. Format drafts with the icon toolbar. Use the previous or next arrow to move through loaded conversations, and Show plain text to switch views when reading an HTML message.

Emails cover workspace invitations and active access, lead assignments and configured outcomes, and meaningful changes to a teammate’s shared task. A task’s responsible member appears in the app. Admins can use Resend email on an active invitation in People & access.

In pre-production, admins can select Simulated delivery or Simulated bounce in Template preview and check the result in Delivery history.

Eligible members receive release highlights and the public notes link. You can turn off announcements from Settings or the Manage email preferences link in the message.

The daily digest shows due and overdue shared tasks, the next deadline and the age of the oldest overdue task. The weekly recap shows completed tasks, leads covered and upcoming work. The on-time statistic is included when the original deadlines are known.

Email clients that support dark-mode styling show the white SalesDrone logo. The text wordmark remains visible if images are blocked.

The sender uses generic copy. Lead names, contact details, task titles, private reminders and comments stay in SalesDrone. The links check current access each time you open them.

![Email updates and task digests — synthetic demo only](../site/assets/screenshots/email-weekly-branded-demo.jpg)

### Questions

**Why did I not get a digest?**

Check that your workspace enabled the digest, your own preference is on, and you have eligible lead tasks. Empty periods, revoked access and daily sending limits can suppress a scheduled delivery.

**Why does Delivery history say Accepted?**

The email provider accepted the request. After a verified delivery receipt arrives, SalesDrone shows Delivered.
