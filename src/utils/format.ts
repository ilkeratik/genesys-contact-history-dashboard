import type { EnrichedInteraction } from "../types";

export function formatDurationMs(ms?: number): string {
  if (ms == null || ms <= 0) return "—";
  const totalSec = Math.round(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}m ${String(secs).padStart(2, "0")}s`;
}

export function formatCompactSec(ms?: number): string {
  if (ms == null || ms <= 0) return "0:00";
  const totalSec = Math.round(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function formatSeconds(sec?: number): string {
  if (sec == null || sec < 0) return "—";
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}m ${String(s).padStart(2, "0")}s`;
}

export function formatShortDate(iso?: string): string {
  if (!iso) return "—";
  try {
    const d = new Date(iso);
    return new Intl.DateTimeFormat("en-GB", {
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: "UTC",
    }).format(d);
  } catch {
    return iso;
  }
}

export function fullName(first?: string, last?: string): string {
  return [first, last].filter(Boolean).join(" ").trim() || "Unnamed Contact";
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export function formatChannel(mediaType?: string): string {
  const m = (mediaType || "unknown").toLowerCase();
  if (m === "voice" || m === "call") return "Voice";
  if (m === "chat") return "Chat";
  if (m === "email") return "Email";
  if (m === "message") return "Message";
  return m;
}

export function maskPhone(phone?: string): string {
  if (!phone) return "—";
  const trimmed = phone.trim();
  const tail = trimmed.slice(-4);
  const prefix = trimmed.startsWith("+") ? trimmed.slice(0, 4) : "";
  return `${prefix} ••• ••• ${tail}`.trim();
}

export function maskEmail(email?: string): string {
  if (!email) return "—";
  const [local, domain] = email.split("@");
  if (!domain) return "••••";
  return `${local.slice(0, 1)}•••@${domain}`;
}

export function maskAccountCode(code?: string): string {
  if (!code) return "—";
  return `••-${code.slice(-4)}`;
}

function csvEscape(val: unknown): string {
  const s = val == null ? "" : String(val);
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function exportHistoryCsv(contactName: string, rows: EnrichedInteraction[]) {
  const header = [
    "conversationId",
    "startTimeUtc",
    "channel",
    "direction",
    "queueName",
    "agentName",
    "handleTimeSec",
    "ivrTimeSec",
    "waitTimeSec",
    "talkTimeSec",
    "heldTimeSec",
    "acwTimeSec",
    "wrapUpName",
    "wrapUpNote",
  ];
  const lines = [header.join(",")];
  for (const r of rows) {
    lines.push(
      [
        r.conversationId,
        r.startTime ?? "",
        formatChannel(r.mediaType),
        r.direction ?? "",
        r.queueName ?? "",
        r.agentName ?? "",
        r.handleTimeMs ? Math.round(r.handleTimeMs / 1000) : "",
        r.ivrTimeMs ? Math.round(r.ivrTimeMs / 1000) : "",
        r.waitTimeMs ? Math.round(r.waitTimeMs / 1000) : "",
        r.talkTimeMs ? Math.round(r.talkTimeMs / 1000) : "",
        r.heldTimeMs ? Math.round(r.heldTimeMs / 1000) : "",
        r.acwTimeMs ? Math.round(r.acwTimeMs / 1000) : "",
        r.wrapUpName ?? "",
        r.wrapUpNote ?? "",
      ]
        .map(csvEscape)
        .join(",")
    );
  }
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const slug = contactName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "contact";
  a.href = url;
  a.download = `${slug}-contact-history.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
