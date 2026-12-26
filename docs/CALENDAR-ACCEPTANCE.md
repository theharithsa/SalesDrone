# Calendar release checks

This is the checklist for [#274](https://github.com/theharithsa/SalesDrone/issues/274).
Record the pre-production commit, time, client version and outcome in the issue.
Use only isolated test accounts with fictional tasks. Never paste a feed address,
provider account, customer record, token, raw network capture or clipboard image
into a report. A live link gives its holder access to a schedule.

## Verify the exact build

1. Run `npm run skills:tree`, `npm run skills:check` and `npm run qa -- release`.
   Check [CalendarService](../skills/salesdrone-calendar/SKILL.md). Confirm the three
   management and download operations each have one owner and task ranges stay with Tasks.
2. Match the deployed commit to the pre-production Actions receipt. Use a local
   installation of Playwright Core with Chromium and WebKit. Set NODE_PATH to its
   node_modules directory if external, and CHROME_PATH for a local Chrome executable.
   Run `node scripts/check-calendar-browser.mjs "$(git rev-parse origin/pre-prod)"`.
   Check the demo captures in test-results for clipped labels, overflow, visible focus
   and controls in both orientations. The test waits for the dialog to settle and checks
   that its footer scrolls into view. It uses a fresh profile without a saved login.
3. Follow [Calendar link verification](observability.md#calendar-link-verification).
   Require positive controls and marker-free feed results after ingestion. Pause
   links if either check fails. Never submit a real credential to a log search.
4. With an Admin and an assigned-scope member, open the same shared lead task.
   Each sees the shared task, only its owner exports it, and private reminders
   stay with their owner. Verify that an archived or inaccessible lead disappears.
   Repeat with a timezone that crosses midnight and a daylight-saving boundary.
5. On an iPhone in Safari, rotate between portrait and landscape. Use VoiceOver
   to hear the selected date, task counts, times and controls. Navigate all four
   views, expand a busy hour, open a task, close it and confirm focus returns.
   Check Next, Previous, Today, Jump to date and the last task after Load more.
   Repeat with a keyboard. Record device observations separately from WebKit automation.

## Verify calendars independently

Use a separate empty calendar for each import, and another for the subscription.
Import Download .ics once. Confirm the local due time and generic title. A later
task change must leave that copy unchanged. Remove it before checking the feed.

In Calendar choose Subscribe, create the link and copy it directly to each test
client. Replacing it between tests will disconnect earlier subscriptions.
Keep the refresh interval and notifications at known settings.

| Client | Subscribe | Record |
| --- | --- | --- |
| [Google Calendar](https://support.google.com/calendar/answer/37100?hl=en) | Other calendars → + → From URL on the web | First appearance and subsequent automatic updates |
| [Apple Calendar](https://support.apple.com/guide/calendar/share-calendars-icl32362/mac) | File → New Calendar Subscription on Mac | Chosen auto-refresh interval and actual update times |
| [Outlook](https://support.microsoft.com/en-us/outlook/import-or-subscribe-to-a-calendar-in-outlook-com-or-outlook-on-the-web) | Add calendar → Subscribe from web | Actual refresh time, which may exceed 24 hours |

For each client record the time of each change and when the client reflects it.
Wait for each transition before making the next change. Record any alerts separately.

- Add a due task. Reschedule it and check for a single updated event.
- Complete, reopen, cancel and reopen it. Check removal and restoration each time.
- Remove access, reassign and archive. Check that the old owner loses the event.
- Replace the link and subscribe to its replacement. Revoke it. Add another
  fictional task. Neither old subscription may receive it. Earlier local copies
  may persist. Remove both subscriptions and the test data.
- Record actual polling frequency and Firestore usage using the [cost budget](FINOPS.md#calendar-feed-budget).

## Promotion decision

The v2.21.0 release covers download guidance and deployment checks. The
[subscription milestone](https://github.com/theharithsa/SalesDrone/milestone/83)
remains open for #270, #273 and #274. HTTP responses establish server behavior only.
Keep activation on hold until the client matrix, device tests, signed-in checks,
privacy review and polling cost checks pass. Production currently
has no public feed route. Before activating production, verify its own ingress,
upstream and Hosting log routing with inert probes, and review the production
origin and opt-in controls in a checked candidate. Never reuse a staging link.
Promote only the exact verified tree through the [release workflow](RELEASE.md).
