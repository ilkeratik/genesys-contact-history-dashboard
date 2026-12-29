import { AlertCircle } from "lucide-react";
import type { GenesysQueue, QueueObservationResponse } from "../types";
import { formatSeconds } from "../utils/format";

interface Props {
  queues: GenesysQueue[];
  ewtByQueue: Record<string, number | undefined>;
  observations: QueueObservationResponse | null;
}

function getMetric(obs: QueueObservationResponse | null, queueId: string, metric: string): number {
  const result = obs?.results?.find((r) => r.group?.queueId === queueId);
  return result?.data?.find((d) => d.metric === metric)?.stats?.count ?? 0;
}

export function QueueHealthWidget({ queues, ewtByQueue, observations }: Props) {
  return (
    <div className="queue-grid">
      {queues.map((q) => {
        const waiting = getMetric(observations, q.id, "oWaiting");
        const interacting = getMetric(observations, q.id, "oInteracting");
        const onQueue = getMetric(observations, q.id, "oOnQueueUsers");
        const ewt = ewtByQueue[q.id];
        const slaRisk = (ewt ?? 0) >= 60 || waiting >= 6;
        return (
          <div key={q.id} className={`queue-card${slaRisk ? " sla-risk" : ""}`}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.4rem", marginBottom: "0.4rem" }}>
              <div className="queue-name" style={{ marginBottom: 0 }} title={q.name}>
                {q.name}
              </div>
              {slaRisk && (
                <span className="badge badge-rose">
                  <AlertCircle size={10} /> SLA Risk
                </span>
              )}
            </div>
            <div className="queue-metrics tabular">
              <div>
                <span style={{ color: "var(--text-muted)" }}>Waiting</span>
                <strong style={{ color: waiting >= 6 ? "var(--rose)" : "var(--text)" }}>
                  {waiting}
                </strong>
              </div>
              <div>
                <span style={{ color: "var(--text-muted)" }}>Active</span>
                <strong>
                  {interacting}/{onQueue}
                </strong>
              </div>
              <div>
                <span style={{ color: "var(--text-muted)" }}>EWT</span>
                <strong style={{ color: slaRisk ? "var(--amber)" : "var(--accent)" }}>
                  {formatSeconds(ewt)}
                </strong>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
