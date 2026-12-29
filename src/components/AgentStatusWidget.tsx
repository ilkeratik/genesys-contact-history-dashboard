import type {
  GenesysQueue,
  GenesysRoutingSkill,
  GenesysRoutingStatus,
  GenesysUser,
  GenesysUserPresence,
} from "../types";
import { Badge, type BadgeTone } from "./ui/Badge";

interface Props {
  user: GenesysUser | null;
  presence: GenesysUserPresence | null;
  routingStatus: GenesysRoutingStatus | null;
  queues: GenesysQueue[];
  skills: GenesysRoutingSkill[];
}

function presenceTone(systemPresence: string): BadgeTone {
  const normalized = systemPresence.toLowerCase();
  if (normalized.includes("queue")) return "teal";
  if (normalized.includes("avail")) return "emerald";
  if (normalized.includes("busy") || normalized.includes("away")) return "rose";
  if (normalized.includes("break") || normalized.includes("meal")) return "amber";
  return "slate";
}

export function AgentStatusWidget({ user, presence, routingStatus, queues, skills }: Props) {
  const systemPresence = presence?.presenceDefinition?.systemPresence ?? "—";

  return (
    <div>
      <div className="agent-kv">
        <div className="kpi-box">
          <div className="kpi-label">Presence</div>
          <div className="agent-badge-wrap">
            <Badge tone={presenceTone(systemPresence)}>{systemPresence}</Badge>
          </div>
        </div>
        <div className="kpi-box">
          <div className="kpi-label">ACD Status</div>
          <div className="agent-badge-wrap">
            <Badge tone="blue">{routingStatus?.status ?? "—"}</Badge>
          </div>
        </div>
      </div>

      {user && (
        <div className="agent-identity">
          <strong>{user.name}</strong>
          {user.title ? ` · ${user.title}` : ""}
        </div>
      )}

      <p className="section-label">Assigned Queues ({queues.length})</p>
      <div className="tag-row tag-row-spaced">
        {queues.map((q) => (
          <Badge key={q.id} tone="slate">
            {q.name}
          </Badge>
        ))}
      </div>

      <p className="section-label">Routing Skills ({skills.length})</p>
      <div className="tag-row">
        {skills.map((s) => (
          <Badge key={s.id} tone="teal">
            {s.name}
          </Badge>
        ))}
      </div>
    </div>
  );
}
