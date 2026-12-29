import { Download, Mail, MessageCircle, MessageSquare, PhoneCall } from "lucide-react";
import { recordAuditEvent } from "../api";
import type { ContactHistoryResponse, EnrichedInteraction, GenesysQueue } from "../types";
import { exportHistoryCsv, formatChannel, formatDurationMs, formatShortDate } from "../utils/format";

interface Props {
  contactName: string;
  history: ContactHistoryResponse | null;
  queues: GenesysQueue[];
  selectedConversationId: string | null;
  onSelectConversation: (interaction: EnrichedInteraction) => void;
  channelFilter: string;
  onChannelFilterChange: (channel: string) => void;
  queueFilter: string;
  onQueueFilterChange: (queueId: string) => void;
  windowDays: number;
  onWindowDaysChange: (days: number) => void;
}

const CHANNELS = ["all", "voice", "chat", "email", "message"];

function ChannelIcon({ mediaType }: { mediaType: string }) {
  const m = mediaType.toLowerCase();
  if (m === "voice" || m === "call") return <PhoneCall size={13} />;
  if (m === "chat") return <MessageSquare size={13} />;
  if (m === "email") return <Mail size={13} />;
  return <MessageCircle size={13} />;
}

function channelBadgeClass(mediaType: string): string {
  const m = mediaType.toLowerCase();
  if (m === "voice" || m === "call") return "badge-teal";
  if (m === "chat") return "badge-blue";
  if (m === "email") return "badge-amber";
  return "badge-emerald";
}

export function ContactHistoryWidget({
  contactName,
  history,
  queues,
  selectedConversationId,
  onSelectConversation,
  channelFilter,
  onChannelFilterChange,
  queueFilter,
  onQueueFilterChange,
  windowDays,
  onWindowDaysChange,
}: Props) {
  const rows = history?.interactions ?? [];

  const handleExport = () => {
    exportHistoryCsv(contactName, rows);
    recordAuditEvent("EXPORT_CSV", `${rows.length} interactions for ${contactName}`);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <div className="filter-bar">
        <div className="filter-pills" role="group" aria-label="Filter by channel">
          {CHANNELS.map((ch) => (
            <button
              key={ch}
              type="button"
              className={`pill-btn${channelFilter === ch ? " active" : ""}`}
              onClick={() => onChannelFilterChange(ch)}
            >
              {ch === "all" ? "All" : formatChannel(ch)}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", gap: "0.35rem", alignItems: "center", flexWrap: "wrap" }}>
          <label htmlFor="queue-filter" className="sr-only">
            Filter by queue
          </label>
          <select
            id="queue-filter"
            className="select-sm"
            value={queueFilter}
            onChange={(e) => onQueueFilterChange(e.target.value)}
          >
            <option value="all">All queues</option>
            {queues.map((q) => (
              <option key={q.id} value={q.id}>
                {q.name}
              </option>
            ))}
          </select>

          <label htmlFor="window-days" className="sr-only">
            Date range
          </label>
          <select
            id="window-days"
            className="select-sm tabular"
            value={windowDays}
            onChange={(e) => onWindowDaysChange(Number(e.target.value))}
          >
            <option value={7}>Last 7d</option>
            <option value={14}>Last 14d</option>
            <option value={30}>Last 30d</option>
            <option value={31}>Max 31d</option>
          </select>

          <button
            type="button"
            className="btn btn-sm"
            onClick={handleExport}
            disabled={rows.length === 0}
            title="Export filtered interactions to CSV"
          >
            <Download size={12} /> CSV
          </button>
        </div>
      </div>

      <div
        className="table-wrapper"
        tabIndex={0}
        role="region"
        aria-label="Customer contact history interactions"
        style={{ flex: 1, minHeight: 0 }}
      >
        <table className="data-table">
          <thead>
            <tr>
              <th>Time (UTC)</th>
              <th>Channel</th>
              <th>Queue</th>
              <th className="hide-narrow">Agent</th>
              <th>Handle</th>
              <th className="hide-narrow">Wrap-up</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const selected = row.conversationId === selectedConversationId;
              const isEscalated = (row.wrapUpName ?? "").toLowerCase().includes("escalat");
              return (
                <tr
                  key={row.conversationId}
                  className={selected ? "selected" : undefined}
                  onClick={() => onSelectConversation(row)}
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelectConversation(row);
                    }
                  }}
                >
                  <th className="tabular" style={{ whiteSpace: "nowrap" }}>
                    {formatShortDate(row.startTime)}
                  </th>
                  <td>
                    <span className={`badge ${channelBadgeClass(row.mediaType)}`}>
                      <ChannelIcon mediaType={row.mediaType} />
                      {formatChannel(row.mediaType)}
                    </span>
                  </td>
                  <td>{row.queueName ?? "—"}</td>
                  <td className="hide-narrow">{row.agentName ?? "—"}</td>
                  <td className="tabular">{formatDurationMs(row.handleTimeMs)}</td>
                  <td className="hide-narrow wrapup-cell" title={row.wrapUpNote ?? row.wrapUpName}>
                    {isEscalated ? (
                      <span className="badge badge-rose">{row.wrapUpName}</span>
                    ) : (
                      row.wrapUpName ?? "—"
                    )}
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="empty-state">
                  No interactions found for the selected filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
