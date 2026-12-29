import { useState } from "react";
import { Check, Download, Mail, MessageCircle, MessageSquare, PhoneCall, X } from "lucide-react";
import type { ContactHistoryResponse, EnrichedInteraction, GenesysQueue } from "../types";
import { exportHistoryCsv, formatChannel, formatDurationMs, formatShortDate } from "../utils/format";
import { Badge, type BadgeTone } from "./ui/Badge";
import { SkeletonTable } from "./ui/Skeleton";

interface Props {
  contactName: string;
  history: ContactHistoryResponse | null;
  queues: GenesysQueue[];
  loading?: boolean;
  selectedConversationId: string | null;
  onSelectConversation: (interaction: EnrichedInteraction) => void;
  channelFilter: string;
  onChannelFilterChange: (channel: string) => void;
  queueFilter: string;
  onQueueFilterChange: (queueId: string) => void;
  onClearFilters: () => void;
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

function channelTone(mediaType: string): BadgeTone {
  const m = mediaType.toLowerCase();
  if (m === "voice" || m === "call") return "teal";
  if (m === "chat") return "blue";
  if (m === "email") return "amber";
  return "emerald";
}

export function ContactHistoryWidget({
  contactName,
  history,
  queues,
  loading,
  selectedConversationId,
  onSelectConversation,
  channelFilter,
  onChannelFilterChange,
  queueFilter,
  onQueueFilterChange,
  onClearFilters,
  windowDays,
  onWindowDaysChange,
}: Props) {
  const [exportMsg, setExportMsg] = useState<string | null>(null);
  const rows = history?.interactions ?? [];
  const hasFilters = channelFilter !== "all" || queueFilter !== "all";

  const handleExport = () => {
    exportHistoryCsv(contactName, rows);
    setExportMsg(`Exported ${rows.length}`);
    window.setTimeout(() => setExportMsg(null), 2200);
  };

  return (
    <div className="history-widget">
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

        <div className="filter-controls">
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
            {exportMsg ? (
              <>
                <Check size={12} /> {exportMsg}
              </>
            ) : (
              <>
                <Download size={12} /> Export CSV
              </>
            )}
          </button>
        </div>
      </div>

      <div className="history-summary tabular">
        <span>
          <strong>{rows.length}</strong> {rows.length === 1 ? "interaction" : "interactions"} · Last{" "}
          {windowDays}d
        </span>
        {hasFilters && (
          <button type="button" className="clear-filter-btn" onClick={onClearFilters}>
            <X size={11} /> Clear filters
          </button>
        )}
      </div>

      {loading && rows.length === 0 ? (
        <SkeletonTable rows={4} />
      ) : (
        <div
          className="table-wrapper"
          tabIndex={0}
          role="region"
          aria-label="Customer contact history interactions"
        >
          <table className="data-table">
            <thead>
              <tr>
                <th>Date &amp; Time</th>
                <th>Channel</th>
                <th>Queue</th>
                <th className="hide-narrow">Agent</th>
                <th>Duration</th>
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
                    <th className="tabular nowrap">{formatShortDate(row.startTime)}</th>
                    <td>
                      <Badge tone={channelTone(row.mediaType)}>
                        <ChannelIcon mediaType={row.mediaType} />
                        {formatChannel(row.mediaType)}
                      </Badge>
                    </td>
                    <td>{row.queueName ?? "—"}</td>
                    <td className="hide-narrow">{row.agentName ?? "—"}</td>
                    <td className="tabular">{formatDurationMs(row.handleTimeMs)}</td>
                    <td className="hide-narrow wrapup-cell" title={row.wrapUpNote ?? row.wrapUpName}>
                      {isEscalated ? (
                        <Badge tone="rose">{row.wrapUpName}</Badge>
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
      )}
    </div>
  );
}
