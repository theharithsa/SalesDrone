---
name: salesdrone-observability
description: "Maintain SalesDrone Dynatrace RUM, OpenTelemetry signals, committed business-event outbox and release reporting. Use for instrumentation changes; tenant investigations may use specialist Dynatrace tooling."
---

# Application observability

Read [the shared operating contract](../SHARED.md) before editing. Paths and commands
are relative to the repository root. Inspect current source rather than assuming
this map is an immutable schema or a standalone microservice.

## Responsibility and entry points

RUM action/request → authenticated API + store spans → committed business outbox → exportTelemetry worker → OTLP/BizEvent ingest; release workflow emits version/commit/deployment metadata.

- [functions/src/telemetry.js](../../functions/src/telemetry.js)
- [functions/src/telemetry-outbox.js](../../functions/src/telemetry-outbox.js)
- [functions/src/observable-store.js](../../functions/src/observable-store.js)
- [apps/web/src/lib/rum.ts](../../apps/web/src/lib/rum.ts)
- [apps/web/public/rum-bootstrap.js](../../apps/web/public/rum-bootstrap.js)
- [scripts/notify-deployment.mjs](../../scripts/notify-deployment.mjs)
- [scripts/collect-deployment.mjs](../../scripts/collect-deployment.mjs)
- [scripts/verify-monitoring.mjs](../../scripts/verify-monitoring.mjs)

## Primary API ownership

No module-specific HTTP endpoints. This module supports the shared application surfaces.

Read the exact request/response/error schemas in [OpenAPI](../../docs/openapi.json)
and the route handler in [app.js](../../functions/src/app.js) when changing an API.

## Data and invariants

telemetryOutbox committed CloudEvents; safe service/version/request context; private token only in Secret Manager/Actions secrets.

- Browser RUM is client-observed. Canonical business events come only from committed server transactions; retain at-least-once event IDs for deduplication.
- Allowlist low-cardinality fields; exclude contact/notes/task titles/URLs/bodies/tokens/prompts. Keep Session Replay disabled and normalize action names.
- Maintain real W3C trace context, request ID correlation, HTTP/protobuf OTLP and independently decoded transport tests. A client action is not proof of a successful backend write.
- Exporter failure must not roll back customer operations. Preserve bounded retries, leases, stable event IDs and rejected/pending work for repair.
- HTTP 202/201 proves ingest acceptance only, not tenant searchability, retention or native RUM-to-trace navigation. Verify each claim at its actual boundary.

The web bootstrap registers a Dynatrace event modifier that normalizes lead
paths and strips avatar URL parameters. The SalesDrone-only user-event
[drop matcher](../../observability/rum-url-privacy.dql) filters records with raw
paths or queries that escape client-side masking. Regress rum-url-privacy.test.ts
and verify the saved rule with synthetic fixture records and count-only Grail
queries.

Owner-approved member email RUM tags remain separate from hashed backend UIDs and anonymous demo identity. Preserve account-switch/sign-out and late-agent handling; regress rum-identity.test.ts. Details remain in the operational references.

Pre-prod deploys retain OTLP, BizEvent and SDLC receipts. Verify the opt-in browser and on-demand synthetic outbox checks in Grail. The outbox check runs the backend code from the verified ingress image and consumes only its committed fixture. Reporting failures cannot undo a deployment.

## Change and diagnosis

Inspect sanitized status/counts and correlation IDs. Test concurrent trace isolation, malformed parent contexts, redirected ingestion endpoints, failed exports and outbox retries. Use dt-obs if available for an instrumentation task; this skill does not require it to exist.

## Verification

- [functions/test/observability.test.js](../../functions/test/observability.test.js)
- [functions/test/app.test.js](../../functions/test/app.test.js)

Apply the shared verification matrix to the changed behavior; these are the
module-specific regression entry points, not a substitute for integration checks.

## Deployment and handoff

All affected functions when shared instrumentation changes (api, reminders, analyzeNotes, leadIntelligence, exportTelemetry), plus Hosting for RUM. Deployment reporting changes belong in the shared Actions workflow.

Use [the release skill](../salesdrone-release/SKILL.md) for authorized publication.
Adjacent owners:

- [salesdrone-data-platform](../salesdrone-data-platform/SKILL.md)
- [salesdrone-release](../salesdrone-release/SKILL.md)
- [salesdrone-api-integrations](../salesdrone-api-integrations/SKILL.md)

Read for detailed behavior:

- [docs/observability.md](../../docs/observability.md)

Send outbox/deployment BizEvents as application/cloudevent+json; native SDLC events use JSON. Keep source and data event.provider identical to avoid conflicting provider normalization; preserve IDs on retries and never replay delivered legacy events merely to rename fields. deliveryFormat=cloudevent-v1 distinguishes corrected delivery receipts. salesdrone.bizevents.delivery counts finalized attempts by bounded outcome/status class, not unique business conversions. scripts/inspect-bizevents.mjs projects queue metadata only and requires existing operator IAM; tenant search needs separate query access. Test the independent collector header, deployment notifier, stale leases and safe metric dimensions.

SettingsAuditTransaction snapshots tracked writes and emits durable per-control metadata independently of OTel availability. queueSettingsAudits shares the domain transaction; never enqueue from client intent or outside commit. Audit change events use settings.audit.committed, bounded 40-key chunks, hashed actor/target/custom IDs and no values. Accepted delivery emits allowlisted settings.audit.delivered OTel logs; logs have normal bounded buffering while the canonical event remains durable. Do not treat collection summary events, chunks and logs as independent saves. Test settings-audit.test.js plus real emulator rollback/persistence. Use verify-settings-audit.mjs only as labelled synthetic transport proof, not a real customer setting change or tenant-search proof.

## Conditional reference

For detailed UI, recovery and integration recipes, read [module recipes](references/maintenance.md) and [observability runbook](references/operations.md) when the affected behavior requires it. Follow current source and the shared contract when older examples differ.

## Known gaps

Use the [journey contract](../../docs/OBSERVABILITY-JOURNEYS.md) for stage/error allowlists, SDK-independent audit/semantic outboxes, dependency/queue metrics, native SDLC routing and RUM provisioning. Tests include observability-contract.test.js, semantic-telemetry.test.js (saved manual follow-up/task facts) and rum-api.test.tsx. HTTP receipts never close tenant/RUM evidence gates.

Lead research reuses HTTP RED, safe Firestore/Gemini dependency spans and worker logs containing processed/indexed/failed counts only. hygieneScans, assistantConversations and assistantRequests participate in committed domain outboxes; state transitions export bounded numeric lifecycle counts. Reporting settings have key-only ai.research audit events. Research operation counters/duration histograms use finite kind/outcome dimensions; async step spans link real request context when available. Never export questions, labels, source text, contacts, replies or embeddings. Derived index writes do not create business events.

Cloud Run ingress completes HTTP-to-api.forward instrumentation and bounded export before finishing the response. Query synthetic trace IDs and revision metrics separately from deployment probes. Keep proxy rejections operational and exclude raw request URLs.

For source-owned detector policies, offline notebook, weighted rates, `_bucket` p95 and read-only validation, follow [the operator handoff](../../observability/README.md). Never auto-install tenant resources; missing data must not resolve an incident. Regress obs:check and observability-pack.test.ts; use verify-monitoring-inputs.mjs only for labelled synthetic transport proof.

For complete per-suite case receipts, reconciliation and export validation, read [the CI evidence runbook](references/operations.md).

Task reschedules join completion/reopen semantic events with fixed action names and allowlisted facts. Task comments and lead-note search/export values stay out of telemetry. Field layout audits use static control keys. Read-only Team ranges and global search reuse route metrics, traces and logs.

GA4 is opt-in and page-scoped. Verify transport and Realtime separately. See [observability](../../docs/observability.md).
