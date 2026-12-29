import { useEffect, useState } from "react";
import { Check, Disc, Plus, Save, Users } from "lucide-react";
import { api } from "../api";
import type { EnrichedInteraction, GenesysConversation, GenesysRecording } from "../types";
import { formatCompactSec, formatDurationMs, formatShortDate } from "../utils/format";

interface Props {
  interaction: EnrichedInteraction | null;
  conversation: GenesysConversation | null;
  recordings: GenesysRecording[];
  onSaved?: () => void;
}

export function ConversationInspectorWidget({
  interaction,
  conversation,
  recordings,
  onSaved,
}: Props) {
  const customerParticipant =
    conversation?.participants?.find((p) => p.purpose?.toLowerCase() === "customer") ??
    conversation?.participants?.[0];

  const [draftAttrs, setDraftAttrs] = useState<Record<string, string>>({});
  const [newKey, setNewKey] = useState("");
  const [newVal, setNewVal] = useState("");
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ text: string; err?: boolean } | null>(null);

  useEffect(() => {
    setDraftAttrs({ ...(customerParticipant?.attributes ?? {}) });
    setStatusMsg(null);
  }, [conversation?.id, customerParticipant?.id]);

  if (!interaction || !conversation) {
    return <div className="empty-state">Select any interaction row to inspect details &amp; recordings.</div>;
  }

  const segments = [
    { key: "ivr", label: "IVR", ms: interaction.ivrTimeMs ?? 0, color: "var(--seg-ivr)" },
    { key: "wait", label: "Wait", ms: interaction.waitTimeMs ?? 0, color: "var(--seg-wait)" },
    { key: "talk", label: "Talk", ms: interaction.talkTimeMs ?? 0, color: "var(--seg-talk)" },
    { key: "hold", label: "Hold", ms: interaction.heldTimeMs ?? 0, color: "var(--seg-hold)" },
    { key: "acw", label: "ACW", ms: interaction.acwTimeMs ?? 0, color: "var(--seg-acw)" },
  ].filter((s) => s.ms > 0);
  const totalSegMs = segments.reduce((sum, s) => sum + s.ms, 0);

  const handleSave = async () => {
    if (!customerParticipant) return;
    setSaving(true);
    setStatusMsg(null);
    try {
      const res = await api.patchParticipantAttributes(
        conversation.id,
        customerParticipant.id,
        draftAttrs
      );
      setStatusMsg({
        text: `Saved via PATCH · X-Correlation-Id: ${res.correlationId ?? "local"}`,
      });
      onSaved?.();
    } catch (e) {
      setStatusMsg({
        text: e instanceof Error ? e.message : "Failed to save attributes",
        err: true,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAddAttr = () => {
    const k = newKey.trim();
    if (!k) return;
    setDraftAttrs((prev) => ({ ...prev, [k]: newVal }));
    setNewKey("");
    setNewVal("");
  };

  return (
    <div>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "0.5rem",
          marginBottom: "0.55rem",
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", alignItems: "center" }}>
          <span className="mono" style={{ fontWeight: 600, fontSize: "0.8rem" }}>
            {conversation.id}
          </span>
          <span className="badge badge-slate">{interaction.direction ?? "inbound"}</span>
          <span className="badge badge-teal tabular">
            Total {formatDurationMs(totalSegMs || interaction.handleTimeMs)}
          </span>
        </div>
        {interaction.wrapUpNote && (
          <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
            “{interaction.wrapUpNote}”
          </div>
        )}
      </div>

      {totalSegMs > 0 && (
        <div className="timeline-box">
          <div className="timeline-bar" role="img" aria-label="Interaction segment timeline">
            {segments.map((seg) => (
              <div
                key={seg.key}
                className="timeline-seg"
                style={{
                  flex: seg.ms,
                  background: seg.color,
                }}
                title={`${seg.label}: ${formatCompactSec(seg.ms)}`}
              />
            ))}
          </div>
          <div className="mix-legend tabular">
            {segments.map((seg) => (
              <span key={seg.key} className="mix-legend-item">
                <span className="legend-dot" style={{ background: seg.color }} />
                {seg.label} {formatCompactSec(seg.ms)}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="inspector-grid">
        <div className="subpanel">
          <h3 style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}>
            <Users size={12} /> Participants &amp; Recordings
          </h3>
          <div style={{ display: "grid", gap: "0.35rem", marginBottom: "0.65rem" }}>
            {(conversation.participants ?? []).map((p) => (
              <div
                key={p.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  fontSize: "0.76rem",
                  padding: "0.3rem 0.45rem",
                  background: "var(--surface)",
                  border: "1px solid var(--border)",
                  borderRadius: "4px",
                }}
              >
                <span style={{ fontWeight: 500 }}>{p.name ?? p.id}</span>
                <span className="badge badge-slate">{p.purpose}</span>
              </div>
            ))}
          </div>

          <h3 style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}>
            <Disc size={12} /> Recordings ({recordings.length})
          </h3>
          {recordings.map((r) => (
            <div
              key={r.id}
              style={{
                fontSize: "0.74rem",
                padding: "0.4rem 0.5rem",
                background: "var(--surface)",
                border: "1px solid var(--border)",
                borderRadius: "4px",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", gap: "0.4rem" }}>
                <strong>{r.media ?? "audio"}</strong>
                <span className="badge badge-emerald">{r.fileState ?? "AVAILABLE"}</span>
              </div>
              <div className="tabular" style={{ color: "var(--text-muted)", marginTop: "0.15rem" }}>
                {formatShortDate(r.startTime)} · {r.id}
              </div>
              {r.annotations?.[0]?.description && (
                <div style={{ color: "var(--text-secondary)", marginTop: "0.2rem" }}>
                  {r.annotations[0].description}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="subpanel">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.45rem" }}>
            <h3 style={{ margin: 0 }}>Participant Attributes (PATCH)</h3>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleSave}
              disabled={saving}
            >
              {saving ? "Saving..." : <><Save size={12} /> Save</>}
            </button>
          </div>

          {Object.entries(draftAttrs).map(([k, v]) => (
            <div key={k} className="attr-row">
              <span className="attr-key" title={k}>
                {k}
              </span>
              <input
                aria-label={`Attribute ${k}`}
                className="attr-input"
                value={v}
                onChange={(e) => setDraftAttrs((prev) => ({ ...prev, [k]: e.target.value }))}
              />
              <span />
            </div>
          ))}

          <div className="attr-row" style={{ marginTop: "0.5rem" }}>
            <input
              aria-label="New attribute key"
              className="attr-input"
              placeholder="newKey"
              value={newKey}
              onChange={(e) => setNewKey(e.target.value)}
            />
            <input
              aria-label="New attribute value"
              className="attr-input"
              placeholder="value"
              value={newVal}
              onChange={(e) => setNewVal(e.target.value)}
            />
            <button type="button" className="btn btn-sm" onClick={handleAddAttr} title="Add attribute">
              <Plus size={12} />
            </button>
          </div>

          {statusMsg && (
            <div className={`toast-inline${statusMsg.err ? " err" : ""}`}>
              {!statusMsg.err && <Check size={12} style={{ verticalAlign: "-2px", marginRight: "0.25rem" }} />}
              {statusMsg.text}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
