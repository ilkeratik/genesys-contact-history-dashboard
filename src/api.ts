import type {
  ContactHistoryResponse,
  CrmCustomer,
  CrmNote,
  CustomerProfileResponse,
  GenesysConversation,
  GenesysConversationSummaries,
  GenesysEstimatedWaitTime,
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
const CUSTOMERS_PREFIX = `${BASE}/api/v1/customers`;
const GENESYS_PREFIX = `${BASE}/api/v1/genesys`;

// Deduplicates identical in-flight GET requests (prevents duplicate/cancelled calls under React StrictMode)
const inFlightGets = new Map<string, Promise<unknown>>();

export class ApiError extends Error {
  readonly status: number;
  readonly title?: string;

  constructor(message: string, status: number, title?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.title = title;
  }
}

async function executeFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const resp = await fetch(url, { ...init, headers });

  if (!resp.ok) {
    let detail = `${resp.status} ${resp.statusText}`;
    let title: string | undefined;
    try {
      const problem = await resp.json();
      title = problem.title;
      detail = problem.detail || problem.title || detail;
    } catch {
      // keep HTTP status fallback
    }
    throw new ApiError(detail, resp.status, title);
  }
  if (resp.status === 204) {
    return undefined as T;
  }
  return (await resp.json()) as T;
}

function request<T>(basePrefix: string, path: string, init?: RequestInit): Promise<T> {
  const url = `${basePrefix}${path}`;
  const method = (init?.method ?? "GET").toUpperCase();
  const canDedupe = method === "GET" && !init?.signal;

  if (canDedupe) {
    const existing = inFlightGets.get(url);
    if (existing) {
      return existing as Promise<T>;
    }
    const promise = executeFetch<T>(url, init).finally(() => {
      inFlightGets.delete(url);
    });
    inFlightGets.set(url, promise);
    return promise;
  }

  return executeFetch<T>(url, init);
}

export const api = {
  getOrganization: (signal?: AbortSignal) =>
    request<GenesysOrganization>(GENESYS_PREFIX, "/organization", { signal }),

  listCustomers: (query?: string, signal?: AbortSignal) => {
    const params = new URLSearchParams();
    if (query?.trim()) params.set("q", query.trim());
    const qs = params.toString();
    return request<CrmCustomer[]>(CUSTOMERS_PREFIX, qs ? `?${qs}` : "", { signal });
  },

  getCustomerProfile: (crmId: string, signal?: AbortSignal) =>
    request<CustomerProfileResponse>(CUSTOMERS_PREFIX, `/${encodeURIComponent(crmId)}`, { signal }),

  addCustomerNote: (crmId: string, text: string, author?: string) =>
    request<CrmNote>(CUSTOMERS_PREFIX, `/${encodeURIComponent(crmId)}/notes`, {
      method: "POST",
      body: JSON.stringify({ text, author }),
    }),

  getCustomerHistory: (
    crmId: string,
    days: number,
    mediaType?: string,
    queueId?: string,
    signal?: AbortSignal
  ) => {
    const params = new URLSearchParams({ days: String(days) });
    if (mediaType && mediaType !== "all") params.set("mediaType", mediaType);
    if (queueId && queueId !== "all") params.set("queueId", queueId);
    return request<ContactHistoryResponse>(
      CUSTOMERS_PREFIX,
      `/${encodeURIComponent(crmId)}/history?${params}`,
      { signal }
    );
  },

  getConversation: (conversationId: string, signal?: AbortSignal) =>
    request<GenesysConversation>(
      GENESYS_PREFIX,
      `/conversations/${encodeURIComponent(conversationId)}`,
      { signal }
    ),

  getConversationRecordings: (conversationId: string, signal?: AbortSignal) =>
    request<GenesysRecording[]>(
      GENESYS_PREFIX,
      `/conversations/${encodeURIComponent(conversationId)}/recordings`,
      { signal }
    ),

  getConversationSummaries: (conversationId: string, signal?: AbortSignal) =>
    request<GenesysConversationSummaries>(
      GENESYS_PREFIX,
      `/conversations/${encodeURIComponent(conversationId)}/summaries`,
      { signal }
    ),

  patchParticipantAttributes: (
    conversationId: string,
    participantId: string,
    attributes: Record<string, string>
  ) =>
    request<Record<string, unknown>>(
      GENESYS_PREFIX,
      `/conversations/${encodeURIComponent(conversationId)}/participants/${encodeURIComponent(participantId)}/attributes`,
      {
        method: "PATCH",
        body: JSON.stringify({ attributes }),
      }
    ),

  getUser: (userId: string, signal?: AbortSignal) =>
    request<GenesysUser>(GENESYS_PREFIX, `/users/${encodeURIComponent(userId)}`, { signal }),
  getUserPresence: (userId: string, signal?: AbortSignal) =>
    request<GenesysUserPresence>(
      GENESYS_PREFIX,
      `/users/${encodeURIComponent(userId)}/presence`,
      { signal }
    ),
  getUserRoutingStatus: (userId: string, signal?: AbortSignal) =>
    request<GenesysRoutingStatus>(
      GENESYS_PREFIX,
      `/users/${encodeURIComponent(userId)}/routing-status`,
      { signal }
    ),
  getUserQueues: (userId: string, signal?: AbortSignal) =>
    request<GenesysPage<GenesysQueue>>(
      GENESYS_PREFIX,
      `/users/${encodeURIComponent(userId)}/queues`,
      { signal }
    ),
  getUserSkills: (userId: string, signal?: AbortSignal) =>
    request<GenesysPage<GenesysRoutingSkill>>(
      GENESYS_PREFIX,
      `/users/${encodeURIComponent(userId)}/skills`,
      { signal }
    ),

  listAllQueues: (signal?: AbortSignal) =>
    request<GenesysQueue[]>(GENESYS_PREFIX, "/queues/all", { signal }),
  getQueueEwt: (queueId: string, signal?: AbortSignal) =>
    request<GenesysEstimatedWaitTime>(
      GENESYS_PREFIX,
      `/queues/${encodeURIComponent(queueId)}/ewt`,
      { signal }
    ),
  queryQueueObservations: (queueIds: string[], signal?: AbortSignal) =>
    request<QueueObservationResponse>(GENESYS_PREFIX, "/analytics/queues/observations", {
      method: "POST",
      signal,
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
};
