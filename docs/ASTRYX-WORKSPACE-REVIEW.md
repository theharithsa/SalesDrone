# Astryx workspace redesign

The workspace uses one neutral theme, surface hierarchy and control scale. The app keeps existing form order and saved field types. The stage picker, native form inputs and portal-based dialogs keep their existing keyboard and validation behavior.

| Surface | Design treatment |
| --- | --- |
| Sign-in and navigation | Public product homepage with an immediate sign-in panel, synthetic desktop and phone screenshots, feature walkthroughs and a direct demo action. The workspace uses a compact sidebar and a visible selected state. |
| Dashboard and Team | Shared bordered surfaces, consistent metric spacing and date controls aligned on the same baseline. |
| Leads and Companies | Consistent collection headings, search and action heights. Leads groups advanced filters in one panel and aligns the stage selector with worksheet cells. |
| Lead details, tasks and notifications | Shared record header, table, action, modal and status styles. Keep the full record and locally scrollable tables on small screens. |
| Settings and imports | Maintain separate Field definitions, Field order and Lead page header. Standard and custom fields share label placement and native controls. |
| Lead Hygiene and Assistant | Shared page margins, panels and composer styling. Existing scope and loading behavior apply. |
| Email Beta | Folder list, conversation preview and reading pane on wide layouts. Narrow layouts open the conversation separately. The composer keeps recipient and subject visible, with labelled icon buttons and keyboard send. |

## Shared typography and action hierarchy

Check the public sign-in contrast and signed-in controls with a saved serif font.
Body controls use the interface typeface. Book mode keeps its handwriting.
With illustrations off, verify centred initials in tables, the full clickable
portrait in the header and an uploaded photo after navigating away and back.
Use synthetic images only. Check the Files toolbar at 320px and desktop widths.

## Control sizes and navigation

Issue #363 used the synthetic workspace in Chromium at standard scale. The measurements below use CSS pixels. Field height includes the border. Search height includes its wrapper.

| Surface | Previous | Revised |
| --- | --- | --- |
| Desktop primary button and single-line enquiry field | 14px type in 32px | 13px type in 28px |
| Enquiry date | 16px type in 32px | 13px type in 28px |
| Settings search | 52px | 28px |
| Enquiry title and description | 20px and 14px | 16px and 12px |
| Phone enquiry hint and button | 16px each | 13px hint and 14px button |

Keep 16px editable text and 48px tap targets on phones. Test wrapped hints, personal scale and the calendar trigger, including after the date component loads. Check Today, Leads, Tasks, Companies, Team, Assistant, Settings and both enquiry editors.

Run `scripts/review-desktop.mjs` against the isolated browser. Verify that the sidebar switches between icons and named links at 600, 1024, 1199, 1200 and 1440px. A saved preference wins over the default width. Resize to a phone and verify the drawer still shows names. This change reuses the browser preference and adds no requests, database reads or business events.

## Interaction references

- [Gmail formatting and keyboard actions](https://support.google.com/mail/answer/6594/keyboard-shortcuts-for-gmail-computer) informed the compose toolbar and keyboard send.
- [Outlook reading pane and list density](https://support.microsoft.com/en-us/outlook/change-the-look-of-your-mailbox-in-outlook-com-and-outlook-on-the-web) informed the separation of folders, previews and reading.
- [Apple Mail conversation reading](https://support.apple.com/guide/mail/read-and-respond-to-emails-mlhlp1010/mac) informed moving between messages and keeping earlier context collapsed.
- [Astryx Neutral foundations](https://astryx.atmeta.com/blog/how-astryx-works) supply the spacing, shape and semantic roles.

## Impact and verification

Existing access checks, writes and endpoints still apply. Previous and next use the current list page and the existing single-thread request. There are no additional idle reads, polling, background writes or telemetry fields. HTML isolation, scoped lead access and plain-text fallback carry through. The shared entry loads the neutral theme, while the larger component CSS and editor stay tied to their routes.

Run `npm run design:dev` and open `/design-review.html`. The canvas uses the app's demo and isolated admin, enquiry and Email fixtures. The synthetic transport cannot send real email. The production build excludes the fixtures.

Browser review covered sidebar navigation at desktop width, the lead stage menu and full record, a narrow new-enquiry dialog, alignment of all four desktop filters, custom multi-select editing at phone and tablet widths, and synthetic email reading and composing at phone, tablet and desktop widths. Also checked the workbook review and a task dialog in dark Book mode at 125% interface scale. Physical-device and Safari review, refreshed public captures and production promotion belong to release acceptance.

### Selection and pipeline motion

Run \`node scripts/review-motion.mjs\` using the isolated demo described in \`scripts/local-browser.mjs\`. The review checks the moving underline, keyboard focus, rapid changes, OS reduced motion and the saved stage marker. At 320–1920 CSS pixels the final lead underline stayed inside the active button. The dashboard test compares each fill with its track and share. Browser evidence covers Chromium emulation only.

Motion Mini adds about 3.5 KiB to the compressed app entry in the local build. Motion is presentational. It starts no extra requests, database operations, polling or telemetry and requires no permission changes. Reverting the UI and package changes leaves saved data intact.

### Homepage and installation

The WebP screenshots under `apps/web/public/product-home/` use demo records or isolated Admin fixtures for Email, Import, Lead Assistant, Lead Hygiene, and lead scoring. The browser captures include a 1360 × 850 desktop and a 390 × 810 phone. The assistant and import use narrower crops for legibility. Crops focus on the featured controls and hide scrollbars during capture. The live workspace keeps its scrolling behavior. The hero loads the dashboard first and defers the remaining images. There are 15 screenshot subjects with light and dark captures at standard and high density. Each theme has about 0.5 MiB of standard WebP images or 1.1 MiB of high-density images across the whole page. The browser loads active variants only, with lower images requested near the viewport. The primary dashboard is about 51 KiB at standard density and 129 KiB at high density. Screenshots open in a keyboard-accessible viewer whose Actual size option preserves readable type on a phone. The workspace walkthrough shows one screenshot at a time, with direct links to Leads, Tasks, Reporting, and Email. Visitors can switch between the lead list and record or between tasks and a reminder form. Lead Intelligence uses side-by-side cards on wide screens. Appearance and Book mode use equally sized previews with contained images and a full-resolution viewer. The walkthrough uses existing static screenshots and browser state. It adds zero API calls, Firestore reads or writes, telemetry events, and hosted media assets. The 23-second captioned tour uses a 707 KiB synthetic screen recording. The browser loads its poster first and requests the video when playback starts. Chromium and WebKit played the video and loaded its six caption cues at 390 and 1440 CSS pixels. The startup mark and homepage motion add no domain actions or telemetry events. Chromium tested the homepage at eight widths from 320 to 1920 CSS pixels, including short windows and both sides of the 680 CSS pixel breakpoint. Images, feature links, dark mode, both demo actions, and the collapsed sidebar mark were verified. The theme and motion follow-up exercises explicit day/night overrides and changes to the device theme, asset dimensions, native anchor links, the one-time media entrance, and reduced-motion preferences. Chromium checked all 30 high-density files, density selection, and opening, scrolling, closing and restoring focus in the screenshot viewer at phone width. The launch test blocks the main module in Chromium to inspect the HTML loader, then allows startup and verifies its handoff to sign-in.

The walkthrough refresh was checked in Chromium at ten widths between 320 and 1920 CSS pixels, including both sides of the 680 and 900 breakpoints, and in WebKit at 390 and 1440 pixels. Checks exercised direct chapter links, keyboard selection, secondary previews, the viewer and focus return, light/dark source selection, reduced motion, and Appearance alignment. The 390 × 568 check also used 125% text size. Browser-engine testing used synthetic records.

The homepage covers leads and companies, tasks and reminders, reporting, Email Beta and digests, Lead Assistant, lead scoring, Lead Hygiene, import and export, appearance, and installation. Sign-in and the in-memory demo remain available at the top.

The existing app identity and standalone launch route are preserved. Favicons, app and Apple touch icons, notification artwork, and the collapsed sidebar use the drone mark. Android has separate regular and maskable icons. Local Chromium reported zero installability errors and loaded all manifest icons. Installed behavior on device and Safari remains part of pre-production acceptance.

### Typography, dates and navigation

Standard uses self-hosted Astryx Neutral Figtree. Personal font choices, Book handwriting and monospace contacts still apply. Date fields use the Astryx popover on desktop and its bottom sheet on touch. The form validates the date and continues to use the existing ISO values and device time zone for reminders. The sidebar count, unread dot and group chevron align on the trailing column of the expanded sidebar. Chromium checked indicator alignment at 390, 768, 1100 and 1440 CSS pixels, including the open phone drawer and collapsed desktop rail. It selected and serialized reminder dates on touch and desktop, and Escape closed the calendar without closing the form in both layouts. These changes reuse the existing data and do not create API routes or telemetry events.
