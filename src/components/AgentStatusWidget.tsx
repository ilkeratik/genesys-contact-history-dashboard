import { useEffect, useState } from "react";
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

const PRESENCE_OPTIONS: { label: string; tone: BadgeTone; dotClass: string }[] = [
  { label: "Available", tone: "emerald", dotClass: "dot-emerald" },
  { label: "On Queue", tone: "teal", dotClass: "dot-teal" },
  { label: "Busy", tone: "rose", dotClass: "dot-rose" },
  { label: "Break", tone: "amber", dotClass: "dot-amber" },
];

export function AgentStatusWidget({ user, presence, routingStatus, queues, skills }: Props) {
  const initialPresence = presence?.presenceDefinition?.systemPresence ?? "On Queue";
  const [selectedPresence, setSelectedPresence] = useState(initialPresence);

  useEffect(() => {
    if (presence?.presenceDefinition?.systemPresence) {
      setSelectedPresence(presence.presenceDefinition.systemPresence);
    }
  }, [presence?.presenceDefinition?.systemPresence]);

  const currentTone =
    PRESENCE_OPTIONS.find((o) => o.label.toLowerCase() === selectedPresence.toLowerCase())?.tone ??
    "emerald";

  return (
    <div>
      <div className="agent-kv">
        <div className="kpi-box">
          <div className="kpi-label">Presence</div>
          <div className="agent-badge-wrap">
            <Badge tone={currentTone}>{selectedPresence}</Badge>
          </div>
        </div>
        <div className="kpi-box">
          <div className="kpi-label">ACD Status</div>
          <div className="agent-badge-wrap">
            <Badge tone="blue">{routingStatus?.status ?? "IDLE"}</Badge>
          </div>
        </div>
      </div>

      <div className="presence-switcher" role="group" aria-label="Switch presence">
        {PRESENCE_OPTIONS.map((opt) => {
          const active = opt.label.toLowerCase() === selectedPresence.toLowerCase();
          return (
            <button
              key={opt.label}
              type="button"
              className={`presence-btn${active ? " active" : ""}`}
              aria-pressed={active}
              onClick={() => setSelectedPresence(opt.label)}
            >
              <span className={`presence-dot ${opt.dotClass}`} aria-hidden="true" />
              {opt.label}
            </button>
          );
        })}
      </div>

      {user && (
        <div className="agent-identity">
          <strong>{user.name}</strong> · {user.title}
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
