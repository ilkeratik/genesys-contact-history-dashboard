import { AlertCircle } from "lucide-react";
import type { GenesysQueue, QueueObservationResponse } from "../types";
import { formatSeconds } from "../utils/format";
import { Badge } from "./ui/Badge";

interface Props {
  queues: GenesysQueue[];
  ewtByQueue: Record<string, number | undefined>;
  observations: QueueObservationResponse | null;
  selectedQueueId: string;
  onSelectQueue: (queueId: string) => void;
}

function getMetric(obs: QueueObservationResponse | null, queueId: string, metric: string): number {
  const result = obs?.results?.find((r) => r.group?.queueId === queueId);
  return result?.data?.find((d) => d.metric === metric)?.stats?.count ?? 0;
}

export function QueueHealthWidget({
  queues,
  ewtByQueue,
  observations,
  selectedQueueId,
  onSelectQueue,
}: Props) {
  return (
    <div className="queue-grid">
      {queues.map((q) => {
        const waiting = getMetric(observations, q.id, "oWaiting");
        const interacting = getMetric(observations, q.id, "oInteracting");
        const onQueue = getMetric(observations, q.id, "oOnQueueUsers");
        const ewt = ewtByQueue[q.id];
        const slaRisk = (ewt ?? 0) >= 60 || waiting >= 6;
        const loadPct = onQueue > 0 ? Math.min(100, Math.round((interacting / onQueue) * 100)) : 0;
        const activeFilter = selectedQueueId === q.id;

        return (
          <button
            key={q.id}
            type="button"
            className={`queue-card${slaRisk ? " sla-risk" : ""}${activeFilter ? " selected" : ""}`}
            onClick={() => onSelectQueue(activeFilter ? "all" : q.id)}
            aria-pressed={activeFilter}
            title={`Click to ${activeFilter ? "clear" : "filter history by"} ${q.name}`}
          >
            <div className="queue-card-head">
              <div className="queue-name" title={q.name}>
                {q.name}
              </div>
              {slaRisk && (
                <Badge tone="rose">
                  <AlertCircle size={10} /> SLA Risk
                </Badge>
              )}
            </div>

            <div className="queue-metrics tabular">
              <div>
                <span className="queue-metric-label">Waiting</span>
                <strong className={waiting >= 6 ? "metric-danger" : undefined}>{waiting}</strong>
              </div>
              <div>
                <span className="queue-metric-label">Active</span>
                <strong>
                  {interacting}/{onQueue}
                </strong>
              </div>
              <div>
                <span className="queue-metric-label">EWT</span>
                <strong className={slaRisk ? "metric-warn" : "metric-accent"}>
                  {formatSeconds(ewt)}
                </strong>
              </div>
            </div>

            <div className="queue-load-track" aria-hidden="true">
              <div
                className={`queue-load-fill${slaRisk ? " risk" : ""}`}
                style={{ width: `${loadPct}%` }}
              />
            </div>
          </button>
        );
      })}
    </div>
  );
}
