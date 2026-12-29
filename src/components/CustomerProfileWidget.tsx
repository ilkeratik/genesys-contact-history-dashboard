import {
  AlertTriangle,
  Building2,
  Eye,
  EyeOff,
  Mail,
  Phone,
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

interface Props {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  customers: CrmCustomer[];
  selectedCrmId: string | null;
  onSelectCustomer: (crmId: string) => void;
  profile: CustomerProfileResponse | null;
  history: ContactHistoryResponse | null;
  detailsVisible: boolean;
  onToggleDetails: () => void;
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
  detailsVisible,
  onToggleDetails,
}: Props) {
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
  const channelOrder = [...new Set([...interactions].reverse().map((i) => formatChannel(i.mediaType)))];
  const isRepeatContact = interactions.length >= 3 && channelOrder.length >= 2;
  const channelEntries = Object.entries(history?.channelBreakdown ?? {});
  const totalChannels = channelEntries.reduce((acc, [, count]) => acc + count, 0);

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
              <div style={{ minWidth: 0 }}>
                <div className="contact-name" style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}>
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
                <span
                  className={`badge ${
                    c.tier === "Platinum"
                      ? "badge-teal"
                      : c.tier === "Gold"
                        ? "badge-amber"
                        : "badge-slate"
                  }`}
                >
                  {c.tier}
                </span>
              )}
            </button>
          );
        })}
        {customers.length === 0 && <div className="empty-state">No matching customers.</div>}
      </div>

      {customer && (
        <>
          <hr className="profile-divider" />
          <div className="profile-header">
            <span className="avatar accent">{initials(fullName(customer.firstName, customer.lastName))}</span>
            <div style={{ minWidth: 0, flex: 1 }}>
              <h3>{fullName(customer.firstName, customer.lastName)}</h3>
              <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                {customer.title} · <span className="mono">{customer.crmId}</span>
                {customer.accountCode
                  ? ` · ${shouldMask ? maskAccountCode(customer.accountCode) : customer.accountCode}`
                  : ""}
              </div>
            </div>
            {customer.tier && <span className="badge badge-teal">{customer.tier}</span>}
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
              onClick={onToggleDetails}
              title={detailsVisible ? "Mask sensitive details" : "Show customer details"}
            >
              {detailsVisible ? <EyeOff size={12} /> : <Eye size={12} />}
              {detailsVisible ? "Hide Details" : "Show Details"}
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
              <div className="profile-meta-row mono" style={{ fontSize: "0.74rem" }}>
                <Mail size={13} />
                <span>{shouldMask ? maskEmail(customer.email) : customer.email}</span>
              </div>
            )}
            {customer.phone && (
              <div className="profile-meta-row tabular mono" style={{ fontSize: "0.74rem" }}>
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
