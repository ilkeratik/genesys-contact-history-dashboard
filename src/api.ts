import type {
  ApiTraceEntry,
  ContactHistoryResponse,
  ContactProfileResponse,
  GenesysCacheStats,
  GenesysConversation,
  GenesysEstimatedWaitTime,
  GenesysExternalContact,
  GenesysOrganization,
  GenesysPage,
  GenesysQueue,
  GenesysRecording,
  GenesysRoutingSkill,
  GenesysRoutingStatus,
  GenesysUser,
  GenesysUserPresence,
  QueueObservationResponse,
} from "./types";

const BASE = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");
const API_PREFIX = `${BASE}/api/v1/genesys`;

export interface ApiResult<T> {
  data: T;
  correlationId: string | null;
}

const MAX_TRACE = 24;
let traceSeq = 1;
let traceEntries: ApiTraceEntry[] = [];
const traceListeners = new Set<(entries: ApiTraceEntry[]) => void>();

function emitTrace(entry: Omit<ApiTraceEntry, "id" | "timestamp">) {
  const next: ApiTraceEntry = {
    ...entry,
    id: traceSeq++,
    timestamp: new Date().toISOString().slice(11, 19),
  };
  traceEntries = [next, ...traceEntries].slice(0, MAX_TRACE);
  traceListeners.forEach((fn) => fn(traceEntries));
}

export function subscribeTrace(listener: (entries: ApiTraceEntry[]) => void): () => void {
  traceListeners.add(listener);
  listener(traceEntries);
  return () => {
    traceListeners.delete(listener);
  };
}

export function recordAuditEvent(action: string, detail: string) {
  emitTrace({
    kind: "audit",
    method: "AUDIT",
    path: `${action} · ${detail}`,
    status: "OK",
    elapsedMs: 0,
    correlationId: null,
  });
}

export function clearTrace() {
  traceEntries = [];
  traceListeners.forEach((fn) => fn(traceEntries));
}

async function request<T>(path: string, init?: RequestInit): Promise<ApiResult<T>> {
  const method = (init?.method ?? "GET").toUpperCase();
  const headers = new Headers(init?.headers);
  if (init?.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const started = performance.now();
  const resp = await fetch(`${API_PREFIX}${path}`, { ...init, headers });
  const elapsedMs = Math.round(performance.now() - started);
  const correlationId = resp.headers.get("X-Correlation-Id");

  emitTrace({
    kind: "api",
    method,
    path,
    status: resp.status,
    elapsedMs,
    correlationId,
  });

  if (!resp.ok) {
    let detail = `${resp.status} ${resp.statusText}`;
    try {
      const problem = await resp.json();
      detail = problem.detail || problem.title || detail;
    } catch {
      // keep HTTP status fallback
    }
    throw new Error(detail);
  }
  if (resp.status === 204) {
    return { data: undefined as T, correlationId };
  }
  return { data: (await resp.json()) as T, correlationId };
}

export const api = {
  getOrganization: () => request<GenesysOrganization>("/organization"),

  listContacts: (query?: string) => {
    const params = new URLSearchParams({ pageNumber: "1", pageSize: "25" });
    if (query?.trim()) params.set("q", query.trim());
    return request<GenesysPage<GenesysExternalContact>>(`/contacts?${params}`);
  },

  getContactProfile: (contactId: string) =>
    request<ContactProfileResponse>(`/contacts/${encodeURIComponent(contactId)}`),

  getContactHistory: (contactId: string, days: number, mediaType?: string, queueId?: string) => {
    const params = new URLSearchParams({ days: String(days) });
    if (mediaType && mediaType !== "all") params.set("mediaType", mediaType);
    if (queueId && queueId !== "all") params.set("queueId", queueId);
    return request<ContactHistoryResponse>(
      `/contacts/${encodeURIComponent(contactId)}/history?${params}`
    );
  },

  getConversation: (conversationId: string) =>
    request<GenesysConversation>(`/conversations/${encodeURIComponent(conversationId)}`),

  getConversationRecordings: (conversationId: string) =>
    request<GenesysRecording[]>(
      `/conversations/${encodeURIComponent(conversationId)}/recordings`
    ),

  patchParticipantAttributes: (
    conversationId: string,
    participantId: string,
    attributes: Record<string, string>
  ) =>
    request<Record<string, unknown>>(
      `/conversations/${encodeURIComponent(conversationId)}/participants/${encodeURIComponent(participantId)}/attributes`,
      {
        method: "PATCH",
        body: JSON.stringify({ attributes }),
      }
    ),

  getUser: (userId: string) => request<GenesysUser>(`/users/${encodeURIComponent(userId)}`),
  getUserPresence: (userId: string) =>
    request<GenesysUserPresence>(`/users/${encodeURIComponent(userId)}/presence`),
  getUserRoutingStatus: (userId: string) =>
    request<GenesysRoutingStatus>(`/users/${encodeURIComponent(userId)}/routing-status`),
  getUserQueues: (userId: string) =>
    request<GenesysPage<GenesysQueue>>(`/users/${encodeURIComponent(userId)}/queues`),
  getUserSkills: (userId: string) =>
    request<GenesysPage<GenesysRoutingSkill>>(`/users/${encodeURIComponent(userId)}/skills`),

  listAllQueues: () => request<GenesysQueue[]>("/queues/all"),
  getQueueEwt: (queueId: string) =>
    request<GenesysEstimatedWaitTime>(`/queues/${encodeURIComponent(queueId)}/ewt`),
  queryQueueObservations: (queueIds: string[]) =>
    request<QueueObservationResponse>("/analytics/queues/observations", {
      method: "POST",
      body: JSON.stringify({
        filter: {
          type: "or",
          predicates: queueIds.map((id) => ({
            dimension: "queueId",
            operator: "matches",
            value: id,
          })),
        },
        metrics: ["oWaiting", "oInteracting", "oOnQueueUsers"],
      }),
    }),

  getCacheStats: () => request<GenesysCacheStats[]>("/cache/stats"),
  evictCache: (cacheName: string) =>
    request<void>(`/cache/${encodeURIComponent(cacheName)}`, { method: "DELETE" }),
  evictAllCaches: () => request<void>("/cache", { method: "DELETE" }),
};

export const SWAGGER_URL = `${BASE}/swagger-ui/index.html`;
export const API_DOCS_URL = `${BASE}/v3/api-docs`;
