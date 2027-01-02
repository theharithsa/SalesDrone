import { RESET_STATE } from "./lead-data-reset.js";
import { randomUUID } from "node:crypto";
import { ROOT, hash, path } from "./policy.js";
import { trackWorkspaceChanges } from "./workspace-revision.js";
export const RESEARCH_TASK_EPOCH_PATH = path(
  "maintenance",
  "leadResearchTasks",
);
export const RESEARCH_BUSINESS_EPOCH_PATH=path('maintenance','leadResearchBusiness');
export const RESEARCH_EPOCH_PATH = path("maintenance", "leadResearchEpoch");
// Independent of telemetry: every source mutation invalidates derived answers
// and queues index maintenance atomically with the business write, even offline.
export function researchStore(base, getTrace = () => null) {
  if (base.researchWrapped) return base;
  return {
    ...base,
    researchWrapped: true,
    run: (fn) =>
      base.run(async (tx) => {
        const epoch = await tx.get(RESEARCH_EPOCH_PATH);
        const taskEpoch = await tx.get(RESEARCH_TASK_EPOCH_PATH);
        const businessEpoch=await tx.get(RESEARCH_BUSINESS_EPOCH_PATH);
        let businessChanged=false;
        let configChanged = false;
        let sharedTaskChanged = false;
        let taskChanged = false;
        const reset = await tx.get(RESET_STATE);
        const sources = new Map();
        const track = (p, value) => {
          if (!p.startsWith(ROOT + "/")) return;
          const [, , collection, id] = p.split("/");
          if (collection === "settings" && ["fields", "scoring"].includes(id))
            configChanged = true;
          if(collection==='settings'&&id==='scoring')businessChanged=true;
          if(['imports','hygieneScans','leadAttachments','leadScores','members','leadTransitions'].includes(collection))businessChanged=true;
          if (collection === "tasks") {
            taskChanged = true;
            if (value?.leadId) sharedTaskChanged = true;
            return;
          }
          if (!["leads", "activities"].includes(collection)) return;
          sources.set(collection + ":" + id, {
            collection,
            sourceId: id,
            leadId: collection === "leads" ? id : value?.leadId || null,
          });
        };
        const changes = trackWorkspaceChanges({
          ...tx,
          // Reuse the same transaction snapshot for opt-in profile checks.
          workspaceEpochs: {
            leads: epoch?.version ?? 0,
            tasks: taskEpoch?.sharedVersion ?? 0,
            config: businessEpoch?.configVersion ?? 0,
          },
          set: (p, v) => {
            track(p, v);
            tx.set(p, v);
          },
          delete: (p) => {
            track(p);
            tx.delete(p);
          },
        });
        const result = await fn(changes.tx);
        changes.flush();
        if (businessChanged || configChanged)
          tx.set(RESEARCH_BUSINESS_EPOCH_PATH, {
            version: (businessEpoch?.version || 0) + Number(businessChanged),
            configVersion: (businessEpoch?.configVersion || 0) + Number(configChanged),
          });
        if (taskChanged)
          tx.set(RESEARCH_TASK_EPOCH_PATH, {
            version: (taskEpoch?.version || 0) + 1,
            sharedVersion: (taskEpoch?.sharedVersion || 0) + Number(sharedTaskChanged),
          });
        if (sources.size) {
          tx.set(RESEARCH_EPOCH_PATH, { version: (epoch?.version || 0) + 1 });
          for (const [key, source] of reset?.active ? [] : sources) {
            const id = hash(key);
            let traceparent = null;
            try {
              traceparent = getTrace() || null;
            } catch {
              // The job can run without trace context if instrumentation is unavailable.
            }
            tx.set(path("researchIndexJobs", id), {
              id,
              ...source,
              traceparent,
              revision: randomUUID(),
              status: "Pending",
              after: null,
            });
          }
        }
        return result;
      }),
  };
}
