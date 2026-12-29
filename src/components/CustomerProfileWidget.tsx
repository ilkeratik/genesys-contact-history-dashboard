import { useState } from "react";
import {
  AlertTriangle,
  Building2,
  Check,
  Eye,
  EyeOff,
  Mail,
  Phone,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
  StickyNote,
} from "lucide-react";
import type { ContactHistoryResponse, CrmCustomer, CustomerProfileResponse } from "../types";
import {
  formatChannel,
  formatDurationMs,
  formatShortDate,
  fullName,
  initials,
  maskAccountCode,
  maskEmail,
  maskPhone,
} from "../utils/format";
import { Badge } from "./ui/Badge";
import { SkeletonLines } from "./ui/Skeleton";

interface Props {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  customers: CrmCustomer[];
  selectedCrmId: string | null;
  onSelectCustomer: (crmId: string) => void;
  profile: CustomerProfileResponse | null;
  history: ContactHistoryResponse | null;
  loading?: boolean;
  detailsVisible: boolean;
  onToggleDetails: () => void;
  onAddNote: (text: string) => Promise<void>;
}

const CHANNEL_COLORS: Record<string, string> = {
  voice: "var(--seg-talk)",
  call: "var(--seg-talk)",
  chat: "var(--seg-acw)",
  email: "var(--seg-wait)",
  message: "var(--emerald)",
};

export function CustomerProfileWidget({
  searchQuery,
  onSearchChange,
  customers,
  selectedCrmId,
  onSelectCustomer,
  profile,
  history,
  loading,
  detailsVisible,
  onToggleDetails,
  onAddNote,
}: Props) {
  const [composerOpen, setComposerOpen] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [noteFeedback, setNoteFeedback] = useState<{ text: string; err?: boolean } | null>(null);

  const customer = profile?.customer;
  const verStatus = customer?.verificationStatus ?? "Unverified";
  const verMethod = customer?.verificationMethod ?? "Pending";
  const isVerified = verStatus.toLowerCase() === "verified";
  const isPartial = verStatus.toLowerCase() === "partial";
  const shouldMask = !detailsVisible;

  const interactions = history?.interactions ?? [];
  const resolvedCount = interactions.filter((i) =>
    (i.wrapUpName ?? "").toLowerCase().includes("resolved")
  ).length;
  const fcrPct =
    interactions.length > 0 ? Math.round((resolvedCount / interactions.length) * 100) : null;
  const hasEscalation = interactions.some((i) =>
    (i.wrapUpName ?? "").toLowerCase().includes("escalat")
  );
  const channelOrder = [
    ...new Set([...interactions].reverse().map((i) => formatChannel(i.mediaType))),
  ];
  const isRepeatContact = interactions.length >= 3 && channelOrder.length >= 2;
  const channelEntries = Object.entries(history?.channelBreakdown ?? {});
  const totalChannels = channelEntries.reduce((acc, [, count]) => acc + count, 0);

  const handleSaveNote = async () => {
    const trimmed = noteText.trim();
    if (!trimmed) return;
    setSavingNote(true);
    setNoteFeedback(null);
    try {
      await onAddNote(trimmed);
      setNoteText("");
      setComposerOpen(false);
      setNoteFeedback({ text: "Note saved to CRM" });
      window.setTimeout(() => setNoteFeedback(null), 2600);
    } catch {
      setNoteFeedback({ text: "Unable to save note. Please try again.", err: true });
    } finally {
      setSavingNote(false);
    }
  };

  return (
    <div>
      <div className="search-row">
        <Search size={14} />
        <label htmlFor="contact-search" className="sr-only">
          Search customers
        </label>
        <input
          id="contact-search"
          type="search"
          className="input with-icon"
          placeholder="Search by name, CRM ID, or account (/)"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>

      <div className="contact-list" role="listbox" aria-label="CRM customers">
        {customers.map((c) => {
          const name = fullName(c.firstName, c.lastName);
          const active = c.crmId === selectedCrmId;
          return (
            <button
              key={c.crmId}
              type="button"
              role="option"
              aria-selected={active}
              className={`contact-item${active ? " active" : ""}`}
              onClick={() => onSelectCustomer(c.crmId)}
            >
              <div className="contact-item-main">
                <div className="contact-name">
                  {name}
                  {c.verificationStatus === "Verified" && (
                    <ShieldCheck size={12} color="var(--emerald)" aria-label="Verified" />
                  )}
                  {c.verificationStatus === "Partial" && (
                    <ShieldQuestion size={12} color="var(--amber)" aria-label="Partial" />
                  )}
                  {c.verificationStatus === "Unverified" && (
                    <ShieldAlert size={12} color="var(--rose)" aria-label="Unverified" />
                  )}
                </div>
                <div className="contact-org">
                  {c.organization ?? "Customer"} · <span className="mono">{c.crmId}</span>
                </div>
              </div>
              {c.tier && (
                <Badge
                  tone={
                    c.tier === "Platinum" ? "teal" : c.tier === "Gold" ? "amber" : "slate"
                  }
                >
                  {c.tier}
                </Badge>
              )}
            </button>
          );
        })}
        {customers.length === 0 && <div className="empty-state">No matching customers.</div>}
      </div>

      {loading && !customer && (
        <>
          <hr className="profile-divider" />
          <SkeletonLines count={5} />
        </>
      )}

      {customer && (
        <>
          <hr className="profile-divider" />
          <div className="profile-header">
            <span className="avatar accent">
              {initials(fullName(customer.firstName, customer.lastName))}
            </span>
            <div className="profile-header-text">
              <h3>{fullName(customer.firstName, customer.lastName)}</h3>
              <div className="profile-subline">
                {customer.title} · <span className="mono">{customer.crmId}</span>
                {customer.accountCode
                  ? ` · ${shouldMask ? maskAccountCode(customer.accountCode) : customer.accountCode}`
                  : ""}
              </div>
            </div>
            {customer.tier && <Badge tone="teal">{customer.tier}</Badge>}
          </div>

          <div className="verification-strip">
            <Badge tone={isVerified ? "emerald" : isPartial ? "amber" : "rose"}>
              {isVerified ? (
                <ShieldCheck size={12} />
              ) : isPartial ? (
                <ShieldQuestion size={12} />
              ) : (
                <ShieldAlert size={12} />
              )}
              {verStatus} · {verMethod}
            </Badge>

            <button
              type="button"
              className="btn btn-sm btn-ghost"
              onClick={onToggleDetails}
              title={detailsVisible ? "Mask sensitive details" : "Show customer details"}
            >
              {detailsVisible ? <EyeOff size={12} /> : <Eye size={12} />}
              {detailsVisible ? "Hide Details" : "Show Details"}
            </button>
          </div>

          {isRepeatContact && (
            <div className="signal-alert" role="status">
              <AlertTriangle size={13} className="signal-alert-icon" />
              <span>
                <strong>Repeat contact:</strong> {interactions.length} touches in{" "}
                {history?.windowDays ?? 30}d ({channelOrder.join(" → ")})
                {hasEscalation ? " · Prior escalation" : ""}
              </span>
            </div>
          )}

          <div className="profile-meta">
            {customer.organization && (
              <div className="profile-meta-row">
                <Building2 size={13} />
                <span>
                  {customer.organization}
                  {customer.region ? ` (${customer.region})` : ""}
                </span>
              </div>
            )}
            {customer.email && (
              <div className="profile-meta-row mono profile-meta-mono">
                <Mail size={13} />
                <span>{shouldMask ? maskEmail(customer.email) : customer.email}</span>
              </div>
            )}
            {customer.phone && (
              <div className="profile-meta-row tabular mono profile-meta-mono">
                <Phone size={13} />
                <span>{shouldMask ? maskPhone(customer.phone) : customer.phone}</span>
              </div>
            )}
          </div>

          <div className="kpi-strip tabular">
            <div className="kpi-box">
              <div className="kpi-label">Interactions</div>
              <div className="kpi-value">{history?.totalInteractions ?? 0}</div>
            </div>
            <div className="kpi-box">
              <div className="kpi-label">Avg Handle</div>
              <div className="kpi-value">{formatDurationMs(history?.avgHandleTimeMs)}</div>
            </div>
            <div className="kpi-box">
              <div className="kpi-label">FCR</div>
              <div className="kpi-value">{fcrPct != null ? `${fcrPct}%` : "—"}</div>
            </div>
          </div>

          {totalChannels > 0 && (
            <div className="mix-section">
              <p className="section-label">Channel Mix ({history?.windowDays ?? 30}d)</p>
              <div className="mix-bar" role="img" aria-label="Channel mix breakdown">
                {channelEntries.map(([ch, count]) => (
                  <div
                    key={ch}
                    className="mix-seg"
                    style={{
                      flex: count,
                      background: CHANNEL_COLORS[ch.toLowerCase()] ?? "var(--text-muted)",
                    }}
                    title={`${formatChannel(ch)}: ${count}`}
                  />
                ))}
              </div>
              <div className="mix-legend tabular">
                {channelEntries.map(([ch, count]) => (
                  <span key={ch} className="mix-legend-item">
                    <span
                      className="legend-dot"
                      style={{
                        background: CHANNEL_COLORS[ch.toLowerCase()] ?? "var(--text-muted)",
                      }}
                    />
                    {formatChannel(ch)} {count}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="notes-header">
            <p className="section-label notes-label">
              <StickyNote size={12} /> CRM Notes ({profile.notes.length})
            </p>
            {!composerOpen && (
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                onClick={() => setComposerOpen(true)}
              >
                <Plus size={12} /> Add Note
              </button>
            )}
          </div>

          {composerOpen && (
            <div className="note-composer">
              <label htmlFor="crm-note-input" className="sr-only">
                New CRM note
              </label>
              <textarea
                id="crm-note-input"
                className="note-textarea"
                rows={2}
                maxLength={1000}
                placeholder="Write a customer note (stored in External CRM)…"
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
              />
              <div className="note-composer-actions">
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    setComposerOpen(false);
                    setNoteText("");
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  disabled={savingNote || !noteText.trim()}
                  onClick={handleSaveNote}
                >
                  {savingNote ? "Saving…" : "Save Note"}
                </button>
              </div>
            </div>
          )}

          {noteFeedback && (
            <div className={`toast-inline${noteFeedback.err ? " err" : ""}`} role="status">
              {!noteFeedback.err && <Check size={12} />} {noteFeedback.text}
            </div>
          )}

          <div className="note-list">
            {profile.notes.map((n) => (
              <div key={n.id} className="note-card">
                <div>{n.text}</div>
                <div className="note-meta">
                  {n.author ?? "Agent"} · {formatShortDate(n.createdAt)}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
