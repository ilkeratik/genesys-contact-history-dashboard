import { Trash2 } from "lucide-react";
import type { GenesysCacheStats } from "../types";

interface Props {
  stats: GenesysCacheStats[];
  onEvictOne: (cacheName: string) => void;
}

export function CacheTelemetryWidget({ stats, onEvictOne }: Props) {
  const ordered = [...stats].sort(
    (a, b) => b.hitCount + b.missCount - (a.hitCount + a.missCount)
  );
  return (
    <div>
      {ordered.map((c) => {
        const pct = Math.round((c.hitRate || 0) * 100);
        const total = c.hitCount + c.missCount;
        return (
          <div key={c.name} className="cache-row">
            <span className="mono" style={{ overflow: "hidden", textOverflow: "ellipsis" }} title={c.name}>
              {c.name.replace("genesys-", "")}
            </span>
            <div className="bar-track" aria-label={`${c.name} hit rate ${pct}%`}>
              <div className="bar-fill" style={{ width: `${pct}%` }} />
            </div>
            <span className="tabular" style={{ textAlign: "right", color: "var(--text-secondary)" }}>
              {total > 0 ? `${pct}% (${c.hitCount}/${total})` : "idle"}
            </span>
            <button
              type="button"
              className="btn btn-sm btn-ghost btn-danger"
              onClick={() => onEvictOne(c.name)}
              title={`Evict ${c.name}`}
              aria-label={`Evict ${c.name} cache`}
            >
              <Trash2 size={12} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
