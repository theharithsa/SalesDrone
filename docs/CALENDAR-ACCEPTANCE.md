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
   Before merge, run `npm run build` on the clean PR commit, then
   `node scripts/check-calendar-browser.mjs "$(git rev-parse HEAD)" --local-build`.
   This checks the built demo on loopback with API and external requests blocked.
   Record local and deployed evidence separately.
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
- Complete and reopen a task with a new due time. Check that it disappears
  then returns with the same event identity. Cancel another pending task and
  check that it stays absent. The API rejects reopening a cancelled task.
  Changing that rule requires a separate product decision.
- Remove access, reassign and archive. Check that the old owner loses the event.
- Replace the link and subscribe to its replacement. Revoke it. Add another
  fictional task. Neither old subscription may receive it. Earlier local copies
  may persist. Remove both subscriptions and the test data.
- Record actual polling frequency and Firestore usage using the [cost budget](FINOPS.md#calendar-feed-budget).

## January 3 candidate and activation decision

[Milestone 83](https://github.com/theharithsa/SalesDrone/milestone/83)
covers the dependency fixes and the paused Calendar path. The January 10
[verification milestone](https://github.com/theharithsa/SalesDrone/milestone/84)
tracks #270, #273 and #274. Keep INS-217, INS-218 and INS-219 open.
Production must remain paused. A PR, a passing emulator or a WebKit run
cannot approve a provider, physical device or rollout.

Use the same private subscription across all three clients. Vishruth records
each result and its time independently. Wait for each refresh before moving on.

| Round | Fictional changes and expected result |
| --- | --- |
| Baseline | T1–T7 appear once each. Confirm generic titles and due times. |
| 1 | Move T1, complete T2, cancel T3, reassign T4, remove lead access for T5, archive the lead for T6 and add T8. Only T1, T7 and T8 remain. |
| 2 | Reopen T2 with a new due time. Only T1, T2, T7 and T8 appear. |
| 3 | Replace the link and add T9. Only the replacement receives T9. |
| 4 | Revoke and add T10. Neither address receives it. Remove local copies. |

Check that 13 January 2027 at 05:00 in Kolkata is 12 January at 18:30
in New York. On 14 March, 12:00 and 13:00 in Kolkata become 01:30 and
03:30 in New York. Use a separate test clock for dates outside 30 days.

INS-219 blocks activation until the signed-in role checks, all client rounds,
iPhone Safari, VoiceOver, 24-hour polling costs and production privacy review
have evidence. Before activation, verify the independently deployed paused
build returns 401 for signed-out management, 404 for an invented feed address
and the paused message for an authorized member. Check production Cloud
Logging and Dynatrace with inert probes only. Review shared limit headroom.
Do not flip the flag as part of deployment. Never reuse a staging link.
