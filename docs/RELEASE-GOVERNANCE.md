# Release governance and carryover audit

Pre-release production baseline verified on 31 October 2026: **2.5.3**, commit `3ebd2f104a1939dcbcef9b4a41338f926713dde3`. The local **2.6.0** value is a candidate, not a published upgrade. Publication is authorized and proceeds only through the implementing PR and required checks.

## Required release sequence

1. Create the versioned GitHub milestone and assign its concrete issues. Use `release:plan`; a version bump without that scope fails.
2. Keep one candidate version throughout implementation, local refinements and PR review. Follow the weekly cadence below when choosing the app version.
3. Complete and review the scoped work. Mark the plan ready only after its acceptance criteria and required checks have evidence.
4. A PR must cover every open issue in that milestone using explicit closing references, or link already completed work. CI checks current GitHub assignments.
5. Publication requires the milestone issues to be closed after merge. Required CI, production version/SHA, documentation and monitoring evidence remain separate gates.
6. Close the release milestone only after its release acceptance is complete. Preserve incomplete issues, decisions and historical scope; no paper closures or silent mass rescheduling.

## Documentation review

Every PR records a documentation decision. Use `Updated:` with the affected
guides or `No change:` with a concrete reason. Before each production
promotion, reconcile README.md and the dated CHANGELOG.md with the release
scope. Review SECURITY.md and the affected product, technical, settings, SDLC,
CI/CD and operator guides. Update changed claims in the PR and record why any
unchanged guide still applies. Refresh affected synthetic screenshots as
required by the documentation skill.

Run the docs and link checks against the candidate. After a successful release,
verify the published guide links and source revision independently of the app.
Record publication failures separately and use the Pages recovery workflow.
See the [App Launchpad audit](APP-LAUNCHPAD-AUDIT.md) for the adoption baseline.

## Weekly production cadence

Schedule the regular production promotion for Sunday in Asia/Kolkata. Put the planned work in
one versioned GitHub milestone and keep that candidate version throughout
development and pre-production verification. If the candidate is unready or
there is nothing to ship, skip the window and explicitly carry unfinished
issues forward. If a smaller release is approved, move unfinished issues to a
separate milestone before marking the verified scope ready. Keep the same issue
identities, dependencies, and open states.

Pre-production can deploy a candidate while its milestone is in planning.
Production promotion requires a ready plan and verified milestone scope. Keep
the app version fixed across pre-production builds, for example
`2.14.0`, and distinguish builds by commit, GitHub Actions run and attempt,
and artifact identity where available. A label such as `2.14.0 · build 3` can
display that build separately. Patch versions such as `2.14.1` identify actual
production fixes. Promote the verified source tree through a PR to `main`.
Publish one tag and changelog entry for the regular release after verification.
Production may match the validated pre-production app version and must never
ship a higher one.

Use the next minor app version for the next regular release with shippable
work, for example `2.15.0` after `2.14.0`. The minor number tracks the SalesDrone
release cadence, including a fixes-only week. Reserve major changes for
breaking releases, and manage the public API contract version independently.

An incident that cannot wait for the next window can ship as an out-of-cycle
patch. Build it from the currently published production scope, exclude
unfinished weekly work, and verify it in a supported pre-production path
before promotion. The current gate requires the checked `pre-prod` source tree.
An isolated hotfix needs a compatible path if `pre-prod` already contains later
work. Keep the same checks and record the incident, patch deployment and
reintegration into the next weekly candidate.

The release owner coordinates the Sunday promotion. GitHub Actions deploys after the checked promotion PR merges. The exact hour, automated window enforcement, numbered build labels and an isolated hotfix workflow remain to be defined.

## Next mobile reminder change

The iOS parity update adds an Apple alert to the existing FCM envelope. Dispatch still performs one send per eligible device and uses the same permission checks, expiry, retry budget, result record and server telemetry. The API and Firestore indexes keep their existing contracts. The release owner should verify notification display and deep linking on an APNs-enabled physical iPhone before promoting this change.

## Current candidate

[v2.6.0 milestone](https://github.com/theharithsa/SalesDrone/milestone/5) contains #95 Lead Hygiene, #96 the dedicated Assistant and #98 release governance. Publication is gated by completed feature checks, PR scope and live milestone state. The 2.6.0 scope is Hygiene, Assistant and this release-governance repair; older issues remain separately open. #71 and #97 remain separate open observability work and must be explicitly triaged, not described as completed by research instrumentation.

## Historical milestone audit

The audit found 35 open issues in four old release-named milestones, plus four unassigned issues before #98 was created. All 35 remain open. These are real outstanding implementation/decision/epic items; old version names are not proof of completion. No original milestone assignment has been silently changed.

| Issue | Historical milestone | Audit disposition |
| --- | --- | --- |
| [#4](https://github.com/theharithsa/SalesDrone/issues/4) Bug: archived leads cannot be restored and still block their contact details (DUPLICATE) | v2.0.2 — Correctness fixes | Implementation/operational acceptance remains open |
| [#7](https://github.com/theharithsa/SalesDrone/issues/7) Epic: Hot-path performance & cost | v2.2.0 — Performance & maintainability | Cross-release epic; child completion still outstanding |
| [#8](https://github.com/theharithsa/SalesDrone/issues/8) Epic: Security hardening | v2.1.0 — Security, data retention & CI/CD | Cross-release epic; child completion still outstanding |
| [#9](https://github.com/theharithsa/SalesDrone/issues/9) Epic: Codebase modularisation & tooling | v2.2.0 — Performance & maintainability | Cross-release epic; child completion still outstanding |
| [#11](https://github.com/theharithsa/SalesDrone/issues/11) Epic: CI/CD consistency | v2.1.0 — Security, data retention & CI/CD | Cross-release epic; child completion still outstanding |
| [#12](https://github.com/theharithsa/SalesDrone/issues/12) Epic: Behaviour decisions needed from the code review | v2.0.2 — Correctness fixes | Cross-release epic; child completion still outstanding |
| [#13](https://github.com/theharithsa/SalesDrone/issues/13) Epic: Product roadmap from the code review | v2.3.0 — Product roadmap | Cross-release epic; child completion still outstanding |
| [#14](https://github.com/theharithsa/SalesDrone/issues/14) Decision: should activity corrections be limited to the author or Admin? | v2.0.2 — Correctness fixes | Behaviour/product decision remains open |
| [#15](https://github.com/theharithsa/SalesDrone/issues/15) Decision: which pending tasks should reassignment and archive cancel? | v2.0.2 — Correctness fixes | Behaviour/product decision remains open |
| [#16](https://github.com/theharithsa/SalesDrone/issues/16) Decision: /summary KPIs hardcode the 'New' stage and 'Connected' outcome | v2.0.2 — Correctness fixes | Behaviour/product decision remains open |
| [#17](https://github.com/theharithsa/SalesDrone/issues/17) Decision: should activity corrections bump lead.version? | v2.0.2 — Correctness fixes | Behaviour/product decision remains open |
| [#18](https://github.com/theharithsa/SalesDrone/issues/18) Decision: support more than two administrators / owner transfer | v2.0.2 — Correctness fixes | Behaviour/product decision remains open |
| [#21](https://github.com/theharithsa/SalesDrone/issues/21) Bug: archive cancels all pending tasks while the UI says only outreach is cancelled | v2.0.2 — Correctness fixes | Implementation/operational acceptance remains open |
| [#23](https://github.com/theharithsa/SalesDrone/issues/23) Epic: Lead lifecycle & data-integrity bugs | v2.0.2 — Correctness fixes | Cross-release epic; child completion still outstanding |
| [#24](https://github.com/theharithsa/SalesDrone/issues/24) Ops: idempotency records (requests) never expire and store full responses | v2.1.0 — Security, data retention & CI/CD | Implementation/operational acceptance remains open |
| [#25](https://github.com/theharithsa/SalesDrone/issues/25) Ops: clean up aiBudgets, delivery, importChunks and pushTests collections | v2.1.0 — Security, data retention & CI/CD | Retention work remains open; approved import details must persist until Admin deletion |
| [#26](https://github.com/theharithsa/SalesDrone/issues/26) Epic: Firestore data retention & TTL | v2.1.0 — Security, data retention & CI/CD | Cross-release epic; child completion still outstanding |
| [#27](https://github.com/theharithsa/SalesDrone/issues/27) Security: add Content-Security-Policy and HSTS to the main app | v2.1.0 — Security, data retention & CI/CD | Implementation/operational acceptance remains open |
| [#28](https://github.com/theharithsa/SalesDrone/issues/28) Security: make bootstrap admins and workspace root configurable | v2.1.0 — Security, data retention & CI/CD | Implementation/operational acceptance remains open |
| [#30](https://github.com/theharithsa/SalesDrone/issues/30) API: map body-parser errors to proper error codes | v2.1.0 — Security, data retention & CI/CD | Partial application fix in PR #72; managed Functions Framework parser boundary remains open (reopened with live evidence) |
| [#33](https://github.com/theharithsa/SalesDrone/issues/33) CI: narrow the partial-deploy window and document rollback | v2.1.0 — Security, data retention & CI/CD | Implementation/operational acceptance remains open |
| [#35](https://github.com/theharithsa/SalesDrone/issues/35) Perf: avoid hot-document contention in Firestore rate limiting | v2.2.0 — Performance & maintainability | Feature/refactor remains open; no verified completion |
| [#37](https://github.com/theharithsa/SalesDrone/issues/37) Search: make search semantics consistent across fields | v2.2.0 — Performance & maintainability | Feature/refactor remains open; no verified completion |
| [#39](https://github.com/theharithsa/SalesDrone/issues/39) Perf/cost: replace per-minute schedulers with event-driven triggers | v2.2.0 — Performance & maintainability | Feature/refactor remains open; no verified completion |
| [#40](https://github.com/theharithsa/SalesDrone/issues/40) Perf: raise reminder dispatch throughput (sequential, 50/min cap) | v2.2.0 — Performance & maintainability | Feature/refactor remains open; no verified completion |
| [#44](https://github.com/theharithsa/SalesDrone/issues/44) Refactor: split functions/src/app.js into per-module routers | v2.2.0 — Performance & maintainability | Feature/refactor remains open; no verified completion |
| [#45](https://github.com/theharithsa/SalesDrone/issues/45) Refactor: split apps/web/src/App.tsx (3.8k lines) | v2.2.0 — Performance & maintainability | Feature/refactor remains open; no verified completion |
| [#46](https://github.com/theharithsa/SalesDrone/issues/46) Refactor: consolidate the layered global CSS files | v2.2.0 — Performance & maintainability | Feature/refactor remains open; no verified completion |
| [#54](https://github.com/theharithsa/SalesDrone/issues/54) Feature: merge duplicate leads | v2.3.0 — Product roadmap | Feature/refactor remains open; no verified completion |
| [#55](https://github.com/theharithsa/SalesDrone/issues/55) Feature: apply batch edits to all rows matching a filter | v2.3.0 — Product roadmap | Feature/refactor remains open; no verified completion |
| [#56](https://github.com/theharithsa/SalesDrone/issues/56) Feature: offboarding — reassign a deactivated member's leads and reminders | v2.3.0 — Product roadmap | Feature/refactor remains open; no verified completion |
| [#57](https://github.com/theharithsa/SalesDrone/issues/57) Feature: signed webhooks for lead and task events | v2.3.0 — Product roadmap | Feature/refactor remains open; no verified completion |
| [#58](https://github.com/theharithsa/SalesDrone/issues/58) Feature: calendar (ICS) export for reminders | v2.3.0 — Product roadmap | Feature/refactor remains open; no verified completion |
| [#59](https://github.com/theharithsa/SalesDrone/issues/59) Feature: full-text search across leads and notes | v2.3.0 — Product roadmap | Feature/refactor remains open; no verified completion |
| [#60](https://github.com/theharithsa/SalesDrone/issues/60) Feature: stage conversion and time-in-stage analytics | v2.3.0 — Product roadmap | Feature/refactor remains open; no verified completion |

## Evidence-bounded triage

#30 cannot be closed from passing inner Express tests: its issue comment records a managed-runtime parser response outside the app envelope. #59 is not completed by an Assistant vector index; it includes product-wide lead/note search. #60 is not completed by observed monthly conversion counts; its broader stage/time-in-stage analytics remain. #15/#21 must be resolved before adding archive actions to Hygiene; the current report stays read-only.

Carryover disposition for this release: keep the historical issues open and outside 2.6.0; no retargeting or completion is implied. Correctness/security issues take priority in subsequent scoped PATCH planning; product epics and unresolved behaviour decisions require their own acceptance scope. #98 establishes this audit and enforced release rules, rather than claiming all historical work is fixed. The audit does not authorize guessing the open behaviour decisions or changing retention rules. Historical release manifests/screenshots remain unchanged.

## Commands

Create the GitHub milestone first, assign its issue list, then prepare its impact plan:

```sh
npm run release:plan -- patch --milestone NUMBER --issues ISSUE1,ISSUE2
npm run release -- patch
```

The first command verifies GitHub scope and writes a new plan without changing versions; it refuses to overwrite an existing plan. The second rechecks the real milestone before touching package/changelog files. Use concrete numeric IDs. Current 2.6.0 review work keeps its existing version; do not run another bump.

CI receives only a read-only GitHub token for milestone checks. PR checks validate closing scope; main/publication checks require completed issue states. The plan remains `planning` while required work is unfinished.

## Unpublished v2.6.0 index-deployment recovery

The first main run 41221586874 failed at Firestore index creation (HTTP 409): an
Assistant request composite was declared twice. Functions/Hosting were skipped and
production remained 2.5.3. Issue #100 joins the same milestone; it is not a new feature
release. No 2.6.0 tag or GitHub release was published.

The recovery record pins failed commit 5b328cd829344d4e067feafc0d5fa8c9870171d5,
run/job, and the previous live identity. CI checks the failed main/deploy outcomes,
skipped app deployment steps, current older live version/SHA, and absent candidate
tag/release before allowing the same candidate on that immediate base. A different
base, live identity, partial app publication or existing tag/release rejects recovery.
After publication this path cannot replace the explicit maintenance/forward-version
rules. Recovery still passes a new PR, milestone completion and all deployment gates.

After that proof succeeds, readiness compares the complete candidate against the
verified prior published commit, so its original API/settings/screenshot impact is
still checked. It does not demand unrelated control/API edits in the index-only PR.
