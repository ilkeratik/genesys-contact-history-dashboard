import { useState } from "react";
import { ArrowRight, Clock, Headset, LayoutGrid, ShieldCheck, Users } from "lucide-react";
import { LAYOUT_PRESETS, MOCK_PERSONAS } from "../layouts";
import type { MockPersona } from "../types";
import { initials } from "../utils/format";
import { Badge } from "./ui/Badge";

interface Props {
  onLogin: (persona: MockPersona) => void;
}

export function LoginView({ onLogin }: Props) {
  const [selectedId, setSelectedId] = useState(MOCK_PERSONAS[0].userId);
  const selected = MOCK_PERSONAS.find((p) => p.userId === selectedId) ?? MOCK_PERSONAS[0];

  return (
    <main className="login-shell">
      <section className="login-card" aria-labelledby="login-heading">
        <div className="login-brand">
          <span className="brand-mark" aria-hidden="true">
            <Headset size={20} />
          </span>
          <div>
            <h1 id="login-heading">Agent Workspace</h1>
            <p className="login-brand-kicker">Customer Context &amp; Contact History</p>
          </div>
        </div>

        <p className="login-subtitle">
          Select a workspace role to open your personalized desktop with customer profiles,
          multi-channel history, and live queue visibility.
        </p>

        <div className="login-capabilities" aria-label="Workspace highlights">
          <span className="capability-pill">
            <Users size={12} /> Customer 360°
          </span>
          <span className="capability-pill">
            <Clock size={12} /> 31-Day History
          </span>
          <span className="capability-pill">
            <LayoutGrid size={12} /> Customizable Grid
          </span>
        </div>

        <div className="login-note">
          <span className="login-note-text">
            <ShieldCheck size={15} />
            Demo workspace — choose a role to sign in
          </span>
          <Badge tone="emerald">Demo</Badge>
        </div>

        <div className="persona-list" role="radiogroup" aria-label="Select role">
          {MOCK_PERSONAS.map((p) => {
            const active = p.userId === selectedId;
            return (
              <button
                key={p.userId}
                type="button"
                role="radio"
                aria-checked={active}
                className={`persona-option${active ? " selected" : ""}`}
                onClick={() => setSelectedId(p.userId)}
              >
                <span className={`avatar${active ? " accent" : ""}`}>{initials(p.name)}</span>
                <span className="persona-meta">
                  <span className="persona-name">{p.name}</span>
                  <span className="persona-role">
                    {p.title} · {p.department}
                  </span>
                  <span className="persona-preset">
                    Default view: {LAYOUT_PRESETS[p.defaultPreset].label}
                  </span>
                </span>
                <Badge tone={p.role === "Supervisor" ? "blue" : "teal"}>{p.role}</Badge>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          className="btn btn-primary btn-lg"
          onClick={() => onLogin(selected)}
        >
          Enter Workspace as {selected.name}
          <ArrowRight size={16} />
        </button>

        <div className="login-footer">
          <span>EU Data Residency · External CRM Profile Lookup</span>
        </div>
      </section>
    </main>
  );
}
