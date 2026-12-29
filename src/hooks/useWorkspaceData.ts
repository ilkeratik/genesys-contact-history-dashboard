import { useCallback, useEffect, useState } from "react";
import { api } from "../api";
import type {
  ContactHistoryResponse,
  CrmCustomer,
  CustomerProfileResponse,
  EnrichedInteraction,
  GenesysConversation,
  GenesysOrganization,
  GenesysQueue,
  GenesysRecording,
  GenesysRoutingSkill,
  GenesysRoutingStatus,
  GenesysUser,
  GenesysUserPresence,
  MockPersona,
  QueueObservationResponse,
} from "../types";

export function useWorkspaceData(persona: MockPersona | null) {
  const [org, setOrg] = useState<GenesysOrganization | null>(null);
  const [queues, setQueues] = useState<GenesysQueue[]>([]);
  const [ewtByQueue, setEwtByQueue] = useState<Record<string, number | undefined>>({});
  const [observations, setObservations] = useState<QueueObservationResponse | null>(null);

  const [agentUser, setAgentUser] = useState<GenesysUser | null>(null);
  const [agentPresence, setAgentPresence] = useState<GenesysUserPresence | null>(null);
  const [agentRoutingStatus, setAgentRoutingStatus] = useState<GenesysRoutingStatus | null>(null);
  const [agentQueues, setAgentQueues] = useState<GenesysQueue[]>([]);
  const [agentSkills, setAgentSkills] = useState<GenesysRoutingSkill[]>([]);

  const [searchQuery, setSearchQuery] = useState("");
  const [customers, setCustomers] = useState<CrmCustomer[]>([]);
  const [selectedCrmId, setSelectedCrmId] = useState<string | null>(null);
  const [profile, setProfile] = useState<CustomerProfileResponse | null>(null);
  const [history, setHistory] = useState<ContactHistoryResponse | null>(null);

  const [channelFilter, setChannelFilter] = useState("all");
  const [queueFilter, setQueueFilter] = useState("all");
  const [windowDays, setWindowDays] = useState(30);

  const [selectedInteraction, setSelectedInteraction] = useState<EnrichedInteraction | null>(null);
  const [conversation, setConversation] = useState<GenesysConversation | null>(null);
  const [recordings, setRecordings] = useState<GenesysRecording[]>([]);

  const [refreshing, setRefreshing] = useState(false);
  const [loadingCustomer, setLoadingCustomer] = useState(false);
  const [loadingConversation, setLoadingConversation] = useState(false);
  const [loadError, setLoadError] = useState(false);

  const loadWorkspaceBasics = useCallback(async (activePersona: MockPersona, signal?: AbortSignal) => {
    setRefreshing(true);
    setLoadError(false);
    try {
      const [orgData, queuesData, userData, presData, rStatusData, uQueuesData, uSkillsData] =
        await Promise.all([
          api.getOrganization(signal),
          api.listAllQueues(signal),
          api.getUser(activePersona.userId, signal),
          api.getUserPresence(activePersona.userId, signal),
          api.getUserRoutingStatus(activePersona.userId, signal),
          api.getUserQueues(activePersona.userId, signal),
          api.getUserSkills(activePersona.userId, signal),
        ]);
      if (signal?.aborted) return;
      setOrg(orgData);
      setQueues(queuesData);
      setAgentUser(userData);
      setAgentPresence(presData);
      setAgentRoutingStatus(rStatusData);
      setAgentQueues(uQueuesData.entities ?? []);
      setAgentSkills(uSkillsData.entities ?? []);

      if (queuesData.length > 0) {
        const ids = queuesData.map((q) => q.id);
        const [obsData, ...ewtResults] = await Promise.all([
          api.queryQueueObservations(ids, signal),
          ...ids.map((id) => api.getQueueEwt(id, signal)),
        ]);
        if (signal?.aborted) return;
        setObservations(obsData);
        const map: Record<string, number | undefined> = {};
        ids.forEach((id, idx) => {
          map[id] = ewtResults[idx]?.estimatedWaitTimeSeconds;
        });
        setEwtByQueue(map);
      }
    } catch (err) {
      if ((err as Error)?.name !== "AbortError") {
        setLoadError(true);
      }
    } finally {
      if (!signal?.aborted) {
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!persona) return;
    const controller = new AbortController();
    loadWorkspaceBasics(persona, controller.signal);
    return () => controller.abort();
  }, [persona, loadWorkspaceBasics]);

  // Debounced External CRM customer search with AbortController
  useEffect(() => {
    if (!persona) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const list = await api.listCustomers(searchQuery, controller.signal);
        if (controller.signal.aborted) return;
        setCustomers(list);
        setSelectedCrmId((current) => {
          if (list.length === 0) return null;
          if (current && list.some((c) => c.crmId === current)) return current;
          return list[0].crmId;
        });
      } catch (err) {
        if ((err as Error)?.name !== "AbortError") {
          setLoadError(true);
        }
      }
    }, 150);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [persona, searchQuery]);

  // Profile (External CRM) & history (Genesys externalTag) for selected CRM ID
  useEffect(() => {
    if (!persona || !selectedCrmId) return;
    const controller = new AbortController();
    setLoadingCustomer(true);
    Promise.all([
      api.getCustomerProfile(selectedCrmId, controller.signal),
      api.getCustomerHistory(selectedCrmId, windowDays, channelFilter, queueFilter, controller.signal),
    ])
      .then(([profData, histData]) => {
        if (controller.signal.aborted) return;
        setProfile(profData);
        setHistory(histData);
        const rows = histData.interactions ?? [];
        if (rows.length > 0) {
          setSelectedInteraction((prev) =>
            prev && rows.some((r) => r.conversationId === prev.conversationId) ? prev : rows[0]
          );
        } else {
          setSelectedInteraction(null);
          setConversation(null);
          setRecordings([]);
        }
      })
      .catch((err) => {
        if ((err as Error)?.name !== "AbortError") {
          setLoadError(true);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoadingCustomer(false);
        }
      });
    return () => controller.abort();
  }, [persona, selectedCrmId, windowDays, channelFilter, queueFilter]);

  // Conversation details + recordings with AbortController
  useEffect(() => {
    if (!persona || !selectedInteraction) return;
    const controller = new AbortController();
    setLoadingConversation(true);
    Promise.all([
      api.getConversation(selectedInteraction.conversationId, controller.signal),
      api.getConversationRecordings(selectedInteraction.conversationId, controller.signal),
    ])
      .then(([convData, recData]) => {
        if (controller.signal.aborted) return;
        setConversation(convData);
        setRecordings(recData ?? []);
      })
      .catch(() => {
        // leave prior detail intact on transient error
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoadingConversation(false);
        }
      });
    return () => controller.abort();
  }, [persona, selectedInteraction]);

  const addNote = useCallback(
    async (text: string) => {
      if (!selectedCrmId) return;
      const created = await api.addCustomerNote(selectedCrmId, text, persona?.name);
      setProfile((prev) => {
        if (!prev || prev.customer.crmId !== selectedCrmId) return prev;
        return { ...prev, notes: [created, ...prev.notes] };
      });
    },
    [selectedCrmId, persona?.name]
  );

  const stepHistory = useCallback(
    (direction: 1 | -1) => {
      const rows = history?.interactions ?? [];
      if (rows.length === 0) return;
      const curIdx = rows.findIndex((r) => r.conversationId === selectedInteraction?.conversationId);
      const nextIdx =
        direction === 1
          ? Math.min(rows.length - 1, curIdx + 1)
          : Math.max(0, curIdx - 1);
      setSelectedInteraction(rows[nextIdx]);
    },
    [history, selectedInteraction]
  );

  const clearFilters = useCallback(() => {
    setChannelFilter("all");
    setQueueFilter("all");
  }, []);

  const focusCustomer = useCallback((crmId: string) => {
    setSelectedCrmId(crmId);
    setChannelFilter("all");
    setQueueFilter("all");
  }, []);

  const refresh = useCallback(() => {
    if (!persona) return;
    loadWorkspaceBasics(persona);
  }, [persona, loadWorkspaceBasics]);

  return {
    org,
    queues,
    ewtByQueue,
    observations,
    agentUser,
    agentPresence,
    agentRoutingStatus,
    agentQueues,
    agentSkills,
    searchQuery,
    setSearchQuery,
    customers,
    selectedCrmId,
    setSelectedCrmId,
    focusCustomer,
    profile,
    history,
    channelFilter,
    setChannelFilter,
    queueFilter,
    setQueueFilter,
    clearFilters,
    windowDays,
    setWindowDays,
    selectedInteraction,
    setSelectedInteraction,
    stepHistory,
    conversation,
    recordings,
    addNote,
    refreshing,
    loadingCustomer,
    loadingConversation,
    loadError,
    refresh,
  };
}
