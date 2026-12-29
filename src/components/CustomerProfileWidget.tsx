import {
  AlertTriangle,
  Building2,
  Eye,
  EyeOff,
  Mail,
  Phone,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
  Search,
  StickyNote,
} from "lucide-react";
import { recordAuditEvent } from "../api";
import type { ContactHistoryResponse, ContactProfileResponse, GenesysExternalContact } from "../types";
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

interface Props {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  contacts: GenesysExternalContact[];
  selectedContactId: string | null;
  onSelectContact: (contactId: string) => void;
  profile: ContactProfileResponse | null;
  history: ContactHistoryResponse | null;
  piiRevealed: boolean;
  onTogglePiiReveal: () => void;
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
  contacts,
  selectedContactId,
  onSelectContact,
  profile,
  history,
  piiRevealed,
  onTogglePiiReveal,
}: Props) {
  const contact = profile?.contact;
  const cf = contact?.customFields ?? {};
  const tier = typeof cf.tier === "string" ? cf.tier : null;
  const region = typeof cf.region === "string" ? cf.region : null;
  const accountCode = typeof cf.accountCode === "string" ? cf.accountCode : null;
  const verStatus = typeof cf.verificationStatus === "string" ? cf.verificationStatus : "Unverified";
  const verMethod = typeof cf.verificationMethod === "string" ? cf.verificationMethod : "Pending";

  const isVerified = verStatus.toLowerCase() === "verified";
  const isPartial = verStatus.toLowerCase() === "partial";
  const shouldMask = !piiRevealed;

  const interactions = history?.interactions ?? [];
  const resolvedCount = interactions.filter((i) =>
    (i.wrapUpName ?? "").toLowerCase().includes("resolved")
  ).length;
  const fcrPct =
    interactions.length > 0 ? Math.round((resolvedCount / interactions.length) * 100) : null;
  const hasEscalation = interactions.some((i) =>
    (i.wrapUpName ?? "").toLowerCase().includes("escalat")
  );
  const channelOrder = [...new Set([...interactions].reverse().map((i) => formatChannel(i.mediaType)))];
  const isRepeatContact = interactions.length >= 3 && channelOrder.length >= 2;
  const channelEntries = Object.entries(history?.channelBreakdown ?? {});
  const totalChannels = channelEntries.reduce((acc, [, count]) => acc + count, 0);

  const handleToggleReveal = () => {
    const nextLabel = piiRevealed ? "MASK_PII" : "REVEAL_PII";
    recordAuditEvent(nextLabel, `${contact?.id ?? "none"} (${fullName(contact?.firstName, contact?.lastName)})`);
    onTogglePiiReveal();
  };

  return (
    <div>
      <div className="search-row">
        <Search size={14} />
        <label htmlFor="contact-search" className="sr-only">
          Search External Contacts
        </label>
        <input
          id="contact-search"
          type="search"
          className="input with-icon"
          placeholder="Search contacts (press / to focus)..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>

      <div className="contact-list" role="listbox" aria-label="External contacts">
        {contacts.map((c) => {
          const name = fullName(c.firstName, c.lastName);
          const cTier = typeof c.customFields?.tier === "string" ? c.customFields.tier : null;
          const cVer =
            typeof c.customFields?.verificationStatus === "string"
              ? c.customFields.verificationStatus
              : null;
          const active = c.id === selectedContactId;
          return (
            <button
              key={c.id}
              type="button"
              role="option"
              aria-selected={active}
              className={`contact-item${active ? " active" : ""}`}
              onClick={() => onSelectContact(c.id)}
            >
              <div style={{ minWidth: 0 }}>
                <div className="contact-name" style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}>
                  {name}
                  {cVer === "Verified" && <ShieldCheck size={12} color="var(--emerald)" aria-label="Verified" />}
                  {cVer === "Partial" && <ShieldQuestion size={12} color="var(--amber)" aria-label="Partial" />}
                  {cVer === "Unverified" && <ShieldAlert size={12} color="var(--rose)" aria-label="Unverified" />}
                </div>
                <div className="contact-org">{c.externalOrganization?.name ?? maskEmail(c.workEmail)}</div>
              </div>
              {cTier && (
                <span
                  className={`badge ${
                    cTier === "Platinum"
                      ? "badge-teal"
                      : cTier === "Gold"
                        ? "badge-amber"
                        : "badge-slate"
                  }`}
                >
                  {cTier}
                </span>
              )}
            </button>
          );
        })}
        {contacts.length === 0 && <div className="empty-state">No matching contacts.</div>}
      </div>

      {contact && (
        <>
          <hr className="profile-divider" />
          <div className="profile-header">
            <span className="avatar accent">{initials(fullName(contact.firstName, contact.lastName))}</span>
            <div style={{ minWidth: 0, flex: 1 }}>
              <h3>{fullName(contact.firstName, contact.lastName)}</h3>
              <div style={{ fontSize: "0.76rem", color: "var(--text-secondary)" }}>
                {contact.title}
                {accountCode ? ` · ${shouldMask ? maskAccountCode(accountCode) : accountCode}` : ""}
              </div>
            </div>
            {tier && <span className="badge badge-teal">{tier}</span>}
          </div>

          <div className="verification-strip">
            <span
              className={`badge ${
                isVerified ? "badge-emerald" : isPartial ? "badge-amber" : "badge-rose"
              }`}
            >
              {isVerified ? (
                <ShieldCheck size={12} />
              ) : isPartial ? (
                <ShieldQuestion size={12} />
              ) : (
                <ShieldAlert size={12} />
              )}
              {verStatus} · {verMethod}
            </span>

            <button
              type="button"
              className="btn btn-sm btn-ghost"
              onClick={handleToggleReveal}
              title={piiRevealed ? "Mask sensitive contact data" : "Reveal PII (audited)"}
            >
              {piiRevealed ? <EyeOff size={12} /> : <Eye size={12} />}
              {piiRevealed ? "Mask PII" : "Reveal PII"}
            </button>
          </div>

          {isRepeatContact && (
            <div className="signal-alert" role="status">
              <AlertTriangle size={13} style={{ flexShrink: 0, marginTop: "1px" }} />
              <span>
                <strong>Repeat contact:</strong> {interactions.length} touches in {history?.windowDays ?? 30}d (
                {channelOrder.join(" → ")})
                {hasEscalation ? " · Prior escalation" : ""}
              </span>
            </div>
          )}

          <div className="profile-meta">
            {contact.externalOrganization?.name && (
              <div className="profile-meta-row">
                <Building2 size={13} />
                <span>
                  {contact.externalOrganization.name}
                  {region ? ` (${region})` : ""}
                </span>
              </div>
            )}
            {contact.workEmail && (
              <div className="profile-meta-row mono" style={{ fontSize: "0.74rem" }}>
                <Mail size={13} />
                <span>{shouldMask ? maskEmail(contact.workEmail) : contact.workEmail}</span>
              </div>
            )}
            {(contact.workPhone?.display || contact.cellPhone?.display) && (
              <div className="profile-meta-row tabular mono" style={{ fontSize: "0.74rem" }}>
                <Phone size={13} />
                <span>
                  {shouldMask
                    ? maskPhone(contact.workPhone?.display ?? contact.cellPhone?.display)
                    : contact.workPhone?.display ?? contact.cellPhone?.display}
                </span>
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
            <div style={{ marginBottom: "0.75rem" }}>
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
                      style={{ background: CHANNEL_COLORS[ch.toLowerCase()] ?? "var(--text-muted)" }}
                    />
                    {formatChannel(ch)} {count}
                  </span>
                ))}
              </div>
            </div>
          )}

          <p className="section-label" style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}>
            <StickyNote size={12} /> CRM Notes ({profile.notes.length})
          </p>
          <div className="note-list">
            {profile.notes.map((n) => (
              <div key={n.id} className="note-card">
                <div>{n.noteText}</div>
                <div className="note-meta">
                  {n.createdBy?.name ?? "Agent"} · {formatShortDate(n.createDate)}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
