import type {
  ContactHistoryResponse,
  CrmCustomer,
  CustomerProfileResponse,
  GenesysConversation,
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

async function request<T>(basePrefix: string, path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const resp = await fetch(`${basePrefix}${path}`, { ...init, headers });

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
    return undefined as T;
  }
  return (await resp.json()) as T;
}

export const api = {
  getOrganization: () => request<GenesysOrganization>(GENESYS_PREFIX, "/organization"),

  listCustomers: (query?: string) => {
    const params = new URLSearchParams();
    if (query?.trim()) params.set("q", query.trim());
    const qs = params.toString();
    return request<CrmCustomer[]>(CUSTOMERS_PREFIX, qs ? `?${qs}` : "");
  },

  getCustomerProfile: (crmId: string) =>
    request<CustomerProfileResponse>(CUSTOMERS_PREFIX, `/${encodeURIComponent(crmId)}`),

  getCustomerHistory: (crmId: string, days: number, mediaType?: string, queueId?: string) => {
    const params = new URLSearchParams({ days: String(days) });
    if (mediaType && mediaType !== "all") params.set("mediaType", mediaType);
    if (queueId && queueId !== "all") params.set("queueId", queueId);
    return request<ContactHistoryResponse>(
      CUSTOMERS_PREFIX,
      `/${encodeURIComponent(crmId)}/history?${params}`
    );
  },

  getConversation: (conversationId: string) =>
    request<GenesysConversation>(GENESYS_PREFIX, `/conversations/${encodeURIComponent(conversationId)}`),

  getConversationRecordings: (conversationId: string) =>
    request<GenesysRecording[]>(
      GENESYS_PREFIX,
      `/conversations/${encodeURIComponent(conversationId)}/recordings`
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

  getUser: (userId: string) => request<GenesysUser>(GENESYS_PREFIX, `/users/${encodeURIComponent(userId)}`),
  getUserPresence: (userId: string) =>
    request<GenesysUserPresence>(GENESYS_PREFIX, `/users/${encodeURIComponent(userId)}/presence`),
  getUserRoutingStatus: (userId: string) =>
    request<GenesysRoutingStatus>(GENESYS_PREFIX, `/users/${encodeURIComponent(userId)}/routing-status`),
  getUserQueues: (userId: string) =>
    request<GenesysPage<GenesysQueue>>(GENESYS_PREFIX, `/users/${encodeURIComponent(userId)}/queues`),
  getUserSkills: (userId: string) =>
    request<GenesysPage<GenesysRoutingSkill>>(GENESYS_PREFIX, `/users/${encodeURIComponent(userId)}/skills`),

  listAllQueues: () => request<GenesysQueue[]>(GENESYS_PREFIX, "/queues/all"),
  getQueueEwt: (queueId: string) =>
    request<GenesysEstimatedWaitTime>(GENESYS_PREFIX, `/queues/${encodeURIComponent(queueId)}/ewt`),
  queryQueueObservations: (queueIds: string[]) =>
    request<QueueObservationResponse>(GENESYS_PREFIX, "/analytics/queues/observations", {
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
};
