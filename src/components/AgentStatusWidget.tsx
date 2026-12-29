import type {
  GenesysQueue,
  GenesysRoutingSkill,
  GenesysRoutingStatus,
  GenesysUser,
  GenesysUserPresence,
} from "../types";

interface Props {
  user: GenesysUser | null;
  presence: GenesysUserPresence | null;
  routingStatus: GenesysRoutingStatus | null;
  queues: GenesysQueue[];
  skills: GenesysRoutingSkill[];
}

export function AgentStatusWidget({ user, presence, routingStatus, queues, skills }: Props) {
  const sysPresence = presence?.presenceDefinition?.systemPresence ?? "Offline";
  return (
    <div>
      <div className="agent-kv">
        <div className="kpi-box">
          <div className="kpi-label">Presence</div>
          <div style={{ marginTop: "0.2rem" }}>
            <span className="badge badge-emerald">{sysPresence}</span>
          </div>
        </div>
        <div className="kpi-box">
          <div className="kpi-label">ACD Status</div>
          <div style={{ marginTop: "0.2rem" }}>
            <span className="badge badge-blue">{routingStatus?.status ?? "IDLE"}</span>
          </div>
        </div>
      </div>

      {user && (
        <div style={{ fontSize: "0.78rem", color: "var(--text-secondary)", marginBottom: "0.55rem" }}>
          <strong style={{ color: "var(--text)" }}>{user.name}</strong> · {user.title}
        </div>
      )}

      <p className="section-label">Assigned Queues ({queues.length})</p>
      <div className="tag-row" style={{ marginBottom: "0.6rem" }}>
        {queues.map((q) => (
          <span key={q.id} className="badge badge-slate">
            {q.name}
          </span>
        ))}
      </div>

      <p className="section-label">Routing Skills ({skills.length})</p>
      <div className="tag-row">
        {skills.map((s) => (
          <span key={s.id} className="badge badge-teal">
            {s.name}
          </span>
        ))}
      </div>
    </div>
  );
}
