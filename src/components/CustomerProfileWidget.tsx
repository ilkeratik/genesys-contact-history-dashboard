import { Building2, Mail, Phone, Search, StickyNote } from "lucide-react";
import type { ContactHistoryResponse, ContactProfileResponse, GenesysExternalContact } from "../types";
import { formatDurationMs, formatShortDate, fullName, initials } from "../utils/format";

interface Props {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  contacts: GenesysExternalContact[];
  selectedContactId: string | null;
  onSelectContact: (contactId: string) => void;
  profile: ContactProfileResponse | null;
  history: ContactHistoryResponse | null;
}

export function CustomerProfileWidget({
  searchQuery,
  onSearchChange,
  contacts,
  selectedContactId,
  onSelectContact,
  profile,
  history,
}: Props) {
  const contact = profile?.contact;
  const tier = typeof contact?.customFields?.tier === "string" ? contact.customFields.tier : null;
  const region = typeof contact?.customFields?.region === "string" ? contact.customFields.region : null;
  const accountCode =
    typeof contact?.customFields?.accountCode === "string" ? contact.customFields.accountCode : null;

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
          placeholder="Search contacts (e.g. Marcus, Elena)..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>

      <div className="contact-list" role="listbox" aria-label="External contacts">
        {contacts.map((c) => {
          const name = fullName(c.firstName, c.lastName);
          const cTier = typeof c.customFields?.tier === "string" ? c.customFields.tier : null;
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
                <div className="contact-name">{name}</div>
                <div className="contact-org">{c.externalOrganization?.name ?? c.workEmail}</div>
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
            <div style={{ minWidth: 0 }}>
              <h3>{fullName(contact.firstName, contact.lastName)}</h3>
              <div style={{ fontSize: "0.76rem", color: "var(--text-secondary)" }}>
                {contact.title}
                {accountCode ? ` · ${accountCode}` : ""}
              </div>
            </div>
            {tier && <span className="badge badge-teal" style={{ marginLeft: "auto" }}>{tier}</span>}
          </div>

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
              <div className="profile-meta-row">
                <Mail size={13} />
                <span>{contact.workEmail}</span>
              </div>
            )}
            {(contact.workPhone?.display || contact.cellPhone?.display) && (
              <div className="profile-meta-row tabular">
                <Phone size={13} />
                <span>{contact.workPhone?.display ?? contact.cellPhone?.display}</span>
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
              <div className="kpi-label">Window</div>
              <div className="kpi-value">{history?.windowDays ?? 30}d</div>
            </div>
          </div>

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
