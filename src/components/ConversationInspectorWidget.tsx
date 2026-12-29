import { useEffect, useMemo, useState } from "react";
import { Check, Disc, Pause, Play, Plus, Save, Users, X } from "lucide-react";
import { api } from "../api";
import type { EnrichedInteraction, GenesysConversation, GenesysRecording } from "../types";
import { formatChannel, formatCompactSec, formatDurationMs, formatShortDate } from "../utils/format";
import { Badge } from "./ui/Badge";
import { SkeletonLines } from "./ui/Skeleton";

interface Props {
  customerName?: string;
  interaction: EnrichedInteraction | null;
  conversation: GenesysConversation | null;
  recordings: GenesysRecording[];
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

const WAVEFORM_BARS = [
  24, 42, 68, 52, 84, 62, 34, 72, 92, 58, 44, 76, 60, 38, 88, 66, 48, 30, 64, 78, 54, 40, 82, 50,
  36, 60, 44, 28,
];

function labelForKey(key: string): string {
  return FIELD_LABELS[key] ?? key;
}

function capitalize(value?: string): string {
  if (!value) return "";
  return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
}

export function ConversationInspectorWidget({
  customerName,
  interaction,
  conversation,
  recordings,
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

  // Simulated playback state for recording preview
  const [playingRecId, setPlayingRecId] = useState<string | null>(null);
  const [playbackSec, setPlaybackSec] = useState(42);

  useEffect(() => {
    const seeded = { ...(customerParticipant?.attributes ?? {}) };
    setInitialAttrs(seeded);
    setDraftAttrs(seeded);
    setStatusMsg(null);
    setPlayingRecId(null);
    setPlaybackSec(42);
  }, [conversation?.id, customerParticipant?.id]);

  const totalDurationSec = Math.max(
    60,
    Math.round((interaction?.handleTimeMs ?? 390000) / 1000)
  );

  useEffect(() => {
    if (!playingRecId) return;
    const id = window.setInterval(() => {
      setPlaybackSec((s) => (s + 1 >= totalDurationSec ? 0 : s + 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [playingRecId, totalDurationSec]);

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
        Select any interaction row to view timeline, participants &amp; case details.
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
  const progressRatio = Math.min(1, playbackSec / totalDurationSec);

  const handleSave = async () => {
    if (!customerParticipant) return;
    setSaving(true);
    setStatusMsg(null);
    try {
      await api.patchParticipantAttributes(conversation.id, customerParticipant.id, draftAttrs);
      setInitialAttrs({ ...draftAttrs });
      setStatusMsg({ text: "Changes saved" });
      onSaved?.();
    } catch {
      setStatusMsg({ text: "Unable to save changes. Please try again.", err: true });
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
          {recordings.map((r) => {
            const isPlaying = playingRecId === r.id;
            const activeBars = Math.round(progressRatio * WAVEFORM_BARS.length);
            return (
              <div key={r.id} className="recording-card">
                <div className="recording-head">
                  <strong>Call Recording</strong>
                  <Badge tone="emerald">{capitalize(r.fileState ?? "AVAILABLE")}</Badge>
                </div>
                <div className="recording-player">
                  <button
                    type="button"
                    className={`play-circle-btn${isPlaying ? " playing" : ""}`}
                    onClick={() => setPlayingRecId(isPlaying ? null : r.id)}
                    aria-label={isPlaying ? "Pause recording preview" : "Play recording preview"}
                  >
                    {isPlaying ? <Pause size={12} /> : <Play size={12} />}
                  </button>
                  <div className="waveform" aria-hidden="true">
                    {WAVEFORM_BARS.map((height, idx) => (
                      <span
                        key={idx}
                        className={`waveform-bar${idx < activeBars ? " active" : ""}`}
                        style={{ height: `${height}%` }}
                      />
                    ))}
                  </div>
                  <span className="mono tabular recording-time">
                    {formatCompactSec(playbackSec * 1000)} / {formatCompactSec(totalDurationSec * 1000)}
                  </span>
                </div>
                <div className="recording-meta tabular">{formatShortDate(r.startTime)}</div>
                {r.annotations?.[0]?.description && (
                  <div className="recording-note">{r.annotations[0].description}</div>
                )}
              </div>
            );
          })}
        </div>

        <div className="subpanel">
          <div className="case-header">
            <div className="case-title-wrap">
              <h3 className="subpanel-heading case-heading">Case Details</h3>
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
              aria-label="Field name"
              className="attr-input"
              placeholder="Field name"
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
            <button type="button" className="btn btn-sm" onClick={handleAddAttr} title="Add field">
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
