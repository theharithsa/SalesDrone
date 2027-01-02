---
name: salesdrone-finops
description: "Review SalesDrone Firebase usage, browser caching, Firestore read/write amplification and service cost. Apply to every feature review, with deeper measurement for queries, polling, jobs, MCP or infrastructure changes."
---

# SalesDrone cost and capacity

Read [SHARED](../SHARED.md) and [the cost and migration plan](../../docs/FINOPS.md). Review alongside the feature owner and release readiness. This skill does not authorize cloud changes or disabling safeguards.

1. Record current traffic by route, source and function, then actual daily Firestore reads, writes and deletes and billable SKUs. Separate project totals, modeled operations, query/index charges and costs. Ask for the missing usage window or export when attribution is unavailable.
2. Estimate reads, writes, scans and fan-out per interaction and per scheduled run. Multiply by page visits, active tabs, polling, retries and distinct callers. Include auth lookups, PAT rate counters, audit/outbox writes and TTL deletes. Give proposed changes a read/write budget and measure repeat visits, idle traffic and peak work.
3. Avoid redundant requests before optimizing execution. Use indexed filters, bounded projection/cursors and scoped aggregates. Reuse only safe short-lived reads in tab memory. Preserve auth, assignment, versions, manual refresh and foreground recovery. Keep contact responses out of persistent storage and shared HTTP caches.
4. Test cold, warm, failed, stale and changed-access paths. Count operations against synthetic fixtures and check production usage separately after approval. Keep logs and metrics low-cardinality and free of data values, IDs, URLs and tokens.
5. Prefer Firebase-managed runtime services for SalesDrone. Retiring the separately deployed ingress requires the parser/authorization tests in [API ingress](../salesdrone-api-ingress/SKILL.md), a reviewed compatibility decision where needed, staged cutover and rollback. Keep Dynatrace, GitHub and explicitly approved providers documented as integrations. Firebase Functions v2 still uses Cloud Run underneath.
6. Keep provider quotas and user budget separate. Set budget alert thresholds and owner response plans before usage grows. Review actual usage before promising savings or declaring a quota met.

## Primary API ownership

None. The route's domain module owns its HTTP contract. Coordinate pagination and limits with [API integrations](../salesdrone-api-integrations/SKILL.md) and [MCP](../salesdrone-mcp/SKILL.md).

Dashboard AI and push-test TTL add one eventual billed delete per expired document and no new request-path operation. Attribute those deletes separately from reads and writes.

Compare ingress billable instance time per request and SKU totals before and after request-based billing. Confirm both service and revision minimums are zero. Tenant searchability of ingress signals is a separate gate from cost measurement.

## Android foreground checks

Use the [Android workspace budget](../../docs/FINOPS.md#android-workspace-cache). Count the full profile request plus one opted-in marker read, and a write for each distinct affected assignee or recipient. Compare real dashboard and list requests with the foreground check rate.

## Transactional email budget

The pilot caps daily delivery attempts, digest computations, Gemini calls,
and per-job query sizes. Reuse bounded due indexes and report the actual
pre-production billing and volume evidence described in [FinOps](../../docs/FINOPS.md)
before enabling production delivery.

Email Beta uses paged reads and reuses the email worker and daily attempt cap. Budget and environment limits live in docs/FINOPS.md.

For Companies, verify projected lead pages, batches of 30 lead IDs and the indexed count fallback for dense task sets against [the read budget](../../docs/FINOPS.md#companies-and-workbook-edits).

Calendar conditional reads still pay for a fresh policy check and the task
window. See the [measured query costs](../../docs/FINOPS.md#calendar-feed-budget)
and compare active client polling rates before increasing the rollout.

For subscriptions, measure peak requests per minute per instance, 429s and
billed reads over 24 hours before activation. The shared 60-request limit
does not establish capacity. Count conditional polls and retries.
