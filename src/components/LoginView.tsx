import { useState } from "react";
import { ArrowRight, Headset, ShieldCheck } from "lucide-react";
import { MOCK_PERSONAS } from "../layouts";
import type { MockPersona } from "../types";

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
            <h1 id="login-heading">Genesys Cloud Workspace</h1>
          </div>
        </div>

        <p className="login-subtitle">
          Contact history &amp; customizable agent dashboard backed by{" "}
          <span className="mono">genesys-cloud-spring-boot-starter</span>.
        </p>

        <div className="login-note">
          <span style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}>
            <ShieldCheck size={15} color="#0f766e" />
            Mock persona login — no password required
          </span>
          <span className="badge badge-emerald">Sandbox</span>
        </div>

        <div className="persona-list" role="radiogroup" aria-label="Select mock persona">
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
                <span className={`avatar${active ? " accent" : ""}`}>
                  {p.name
                    .split(" ")
                    .map((x) => x[0])
                    .join("")}
                </span>
                <span className="persona-meta">
                  <span className="persona-name">{p.name}</span>
                  <span className="persona-role" style={{ display: "block" }}>
                    {p.title} · {p.department}
                  </span>
                </span>
                <span className={`badge ${p.role === "Supervisor" ? "badge-blue" : "badge-teal"}`}>
                  {p.role}
                </span>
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
          <span className="mono">mypurecloud.ie · WireMock</span>
          <a
            href="https://github.com/ilkeratik/genesys-cloud-spring-boot-starter"
            target="_blank"
            rel="noopener noreferrer"
          >
            Backend API repo ↗
          </a>
        </div>
      </section>
    </main>
  );
}
