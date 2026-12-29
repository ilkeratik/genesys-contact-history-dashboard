import { useEffect, useMemo, useState } from "react";
import { Check, Disc, Plus, Save, Sparkles, Users, X } from "lucide-react";
import { api } from "../api";
import type {
  ConversationSessionSummary,
  EnrichedInteraction,
  GenesysConversation,
  GenesysRecording,
} from "../types";
import { formatChannel, formatCompactSec, formatDurationMs, formatShortDate } from "../utils/format";
import { Badge } from "./ui/Badge";
import { SkeletonLines } from "./ui/Skeleton";

interface Props {
  customerName?: string;
  interaction: EnrichedInteraction | null;
  conversation: GenesysConversation | null;
  recordings: GenesysRecording[];
  summaries: ConversationSessionSummary[];
  loading?: boolean;
  onSaved?: () => void;
}

const FIELD_LABELS: Record<string, string> = {
  crmId: "CRM ID",
  crmCaseId: "Case ID",
  intent: "Topic",
  tier: "Tier",
  preferredLanguage: "Language",
  verified: "Verified",
};

function labelForKey(key: string): string {
  return FIELD_LABELS[key] ?? key;
}

function capitalize(value?: string): string {
  if (!value) return "";
  return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
}

function formatConfidence(value?: number): string | null {
  if (value == null || !Number.isFinite(value)) return null;
  return `${Math.round(value * 100)}%`;
}

export function ConversationInspectorWidget({
  customerName,
  interaction,
  conversation,
  recordings,
  summaries,
  loading,
  onSaved,
}: Props) {
  const customerParticipant =
    conversation?.participants?.find((p) => p.purpose?.toLowerCase() === "customer") ??
    conversation?.participants?.[0];

  const [initialAttrs, setInitialAttrs] = useState<Record<string, string>>({});
  const [draftAttrs, setDraftAttrs] = useState<Record<string, string>>({});
  const [newKey, setNewKey] = useState("");
  const [newVal, setNewVal] = useState("");
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ text: string; err?: boolean } | null>(null);

  useEffect(() => {
    const seeded = { ...(customerParticipant?.attributes ?? {}) };
    setInitialAttrs(seeded);
    setDraftAttrs(seeded);
    setStatusMsg(null);
  }, [conversation?.id, customerParticipant?.id]);

  const isDirty = useMemo(() => {
    const keysA = Object.keys(initialAttrs);
    const keysB = Object.keys(draftAttrs);
    if (keysA.length !== keysB.length) return true;
    return keysB.some((k) => initialAttrs[k] !== draftAttrs[k]);
  }, [initialAttrs, draftAttrs]);

  if (loading && !conversation) {
    return <SkeletonLines count={5} />;
  }

  if (!interaction || !conversation) {
    return (
      <div className="empty-state">
        Select an interaction to view its Agent Copilot summary, timeline, participants, and attributes.
      </div>
    );
  }

  const segments = [
    { key: "ivr", label: "IVR", ms: interaction.ivrTimeMs ?? 0, color: "var(--seg-ivr)" },
    { key: "wait", label: "Wait", ms: interaction.waitTimeMs ?? 0, color: "var(--seg-wait)" },
    { key: "talk", label: "Talk", ms: interaction.talkTimeMs ?? 0, color: "var(--seg-talk)" },
    { key: "hold", label: "Hold", ms: interaction.heldTimeMs ?? 0, color: "var(--seg-hold)" },
    { key: "acw", label: "Wrap-up", ms: interaction.acwTimeMs ?? 0, color: "var(--seg-acw)" },
  ].filter((s) => s.ms > 0);
  const totalSegMs = segments.reduce((sum, s) => sum + s.ms, 0);
  const primarySummary = summaries[0];
  const summaryText = primarySummary?.editedSummary?.text || primarySummary?.text;
  const summaryConfidence = formatConfidence(primarySummary?.confidence);

  const handleSave = async () => {
    if (!customerParticipant) return;
    setSaving(true);
    setStatusMsg(null);
    try {
      await api.patchParticipantAttributes(conversation.id, customerParticipant.id, draftAttrs);
      setInitialAttrs({ ...draftAttrs });
      setStatusMsg({ text: "Saved to Genesys" });
      onSaved?.();
    } catch {
      setStatusMsg({ text: "Unable to save attributes. Please try again.", err: true });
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

  const handleRemoveAttr = (key: string) => {
    setDraftAttrs((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const crmTag = interaction.externalTag ?? conversation.externalTag;

  return (
    <div>
      <div className="inspector-top">
        <div className="inspector-title-group">
          <span className="inspector-heading">
            {capitalize(interaction.direction ?? "inbound")} {formatChannel(interaction.mediaType)} ·{" "}
            {formatShortDate(interaction.startTime)}
          </span>
          <Badge tone="teal" className="tabular">
            Total {formatDurationMs(totalSegMs || interaction.handleTimeMs)}
          </Badge>
          {crmTag && (
            <Badge tone="slate" className="mono">
              {crmTag}
            </Badge>
          )}
        </div>
        {interaction.wrapUpNote && (
          <div className="inspector-quote">“{interaction.wrapUpNote}”</div>
        )}
      </div>

      {primarySummary && summaryText ? (
        <section className="copilot-box" aria-label="Agent Copilot summary">
          <div className="copilot-head">
            <span className="copilot-title">
              <Sparkles size={13} /> Agent Copilot Summary
            </span>
            <div className="copilot-badges">
              {primarySummary.status && <Badge tone="emerald">{primarySummary.status}</Badge>}
              {summaryConfidence && (
                <Badge tone="teal" className="tabular">
                  {summaryConfidence} confidence
                </Badge>
              )}
            </div>
          </div>
          <p className="copilot-text">{summaryText}</p>
          {(primarySummary.predictedReason?.text || primarySummary.predictedResolution?.text) && (
            <div className="copilot-details">
              {primarySummary.predictedReason?.text && (
                <div>
                  <span className="copilot-detail-label">Reason:</span>{" "}
                  {primarySummary.predictedReason.text}
                </div>
              )}
              {primarySummary.predictedResolution?.text && (
                <div>
                  <span className="copilot-detail-label">Resolution:</span>{" "}
                  {primarySummary.predictedResolution.text}
                </div>
              )}
            </div>
          )}
          {primarySummary.predictedWrapupCodes && primarySummary.predictedWrapupCodes.length > 0 && (
            <div className="copilot-wrapups">
              <span className="copilot-detail-label">Suggested wrap-up:</span>
              <div className="tag-row">
                {primarySummary.predictedWrapupCodes.map((w, idx) => {
                  const pct = formatConfidence(w.confidence);
                  return (
                    <Badge key={w.id ?? `${w.name}-${idx}`} tone="blue" className="tabular">
                      {w.name ?? w.id}
                      {pct ? ` · ${pct}` : ""}
                    </Badge>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      ) : (
        <div className="copilot-empty">
          <Sparkles size={12} /> No Agent Copilot summary available for this interaction.
        </div>
      )}

      {totalSegMs > 0 && (
        <div className="timeline-box">
          <div className="timeline-bar" role="img" aria-label="Interaction segment timeline">
            {segments.map((seg) => (
              <div
                key={seg.key}
                className="timeline-seg"
                style={{ flex: seg.ms, background: seg.color }}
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
          <h3 className="subpanel-heading">
            <Users size={12} /> Participants
          </h3>
          <div className="participant-list">
            {(conversation.participants ?? []).map((p) => {
              const isCustomer = p.purpose?.toLowerCase() === "customer";
              const displayName =
                isCustomer && customerName ? customerName : p.name ?? "Participant";
              return (
                <div key={p.id} className="participant-row">
                  <span className="participant-name">{displayName}</span>
                  <Badge tone="slate">{capitalize(p.purpose)}</Badge>
                </div>
              );
            })}
          </div>

          <h3 className="subpanel-heading">
            <Disc size={12} /> Recordings ({recordings.length})
          </h3>
          {recordings.length === 0 && (
            <div className="recording-empty">No recordings attached to this interaction.</div>
          )}
          {recordings.map((r) => (
            <div key={r.id} className="recording-card">
              <div className="recording-head">
                <strong>{r.name ?? "Recording"}</strong>
                <Badge tone="emerald">{capitalize(r.fileState ?? "AVAILABLE")}</Badge>
              </div>
              <div className="recording-meta tabular">
                {capitalize(r.media ?? "audio")}
                {r.mediaSubtype ? ` · ${r.mediaSubtype}` : ""} · {formatShortDate(r.startTime)}
              </div>
              {r.annotations?.[0]?.description && (
                <div className="recording-note">{r.annotations[0].description}</div>
              )}
            </div>
          ))}
        </div>

        <div className="subpanel">
          <div className="case-header">
            <div className="case-title-wrap">
              <h3 className="subpanel-heading case-heading">Participant Attributes</h3>
              {isDirty && <Badge tone="amber">Unsaved</Badge>}
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleSave}
              disabled={saving}
            >
              {saving ? (
                "Saving…"
              ) : (
                <>
                  <Save size={12} /> Save
                </>
              )}
            </button>
          </div>

          {Object.entries(draftAttrs).map(([k, v]) => (
            <div key={k} className="attr-row">
              <span className="attr-key" title={labelForKey(k)}>
                {labelForKey(k)}
              </span>
              <input
                aria-label={labelForKey(k)}
                className="attr-input"
                value={v}
                onChange={(e) => setDraftAttrs((prev) => ({ ...prev, [k]: e.target.value }))}
              />
              {!(k in FIELD_LABELS) ? (
                <button
                  type="button"
                  className="btn btn-sm btn-ghost attr-remove"
                  onClick={() => handleRemoveAttr(k)}
                  title={`Remove ${k}`}
                  aria-label={`Remove ${k}`}
                >
                  <X size={12} />
                </button>
              ) : (
                <span />
              )}
            </div>
          ))}

          <div className="attr-row attr-add-row">
            <input
              aria-label="Attribute key"
              className="attr-input"
              placeholder="Attribute key"
              value={newKey}
              onChange={(e) => setNewKey(e.target.value)}
            />
            <input
              aria-label="Value"
              className="attr-input"
              placeholder="Value"
              value={newVal}
              onChange={(e) => setNewVal(e.target.value)}
            />
            <button type="button" className="btn btn-sm" onClick={handleAddAttr} title="Add attribute">
              <Plus size={12} />
            </button>
          </div>

          {statusMsg && (
            <div className={`toast-inline${statusMsg.err ? " err" : ""}`} role="status">
              {!statusMsg.err && <Check size={12} />} {statusMsg.text}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
