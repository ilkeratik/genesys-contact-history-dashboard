import { useCallback, useEffect, useState } from "react";
import { api } from "../api";
import type {
  ContactHistoryResponse,
  ConversationSessionSummary,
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
  const [summaries, setSummaries] = useState<ConversationSessionSummary[]>([]);

  const [refreshing, setRefreshing] = useState(false);
  const [loadingCustomer, setLoadingCustomer] = useState(false);
  const [loadingConversation, setLoadingConversation] = useState(false);
  const [loadError, setLoadError] = useState(false);

  const loadWorkspaceBasics = useCallback(
    async (activePersona: MockPersona, isCancelled: () => boolean = () => false) => {
      setRefreshing(true);
      setLoadError(false);
      try {
        const [orgData, queuesData, userData, presData, rStatusData, uQueuesData, uSkillsData] =
          await Promise.all([
            api.getOrganization(),
            api.listAllQueues(),
            api.getUser(activePersona.userId),
            api.getUserPresence(activePersona.userId),
            api.getUserRoutingStatus(activePersona.userId),
            api.getUserQueues(activePersona.userId),
            api.getUserSkills(activePersona.userId),
          ]);
        if (isCancelled()) return;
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
            api.queryQueueObservations(ids),
            ...ids.map((id) => api.getQueueEwt(id)),
          ]);
          if (isCancelled()) return;
          setObservations(obsData);
          const map: Record<string, number | undefined> = {};
          ids.forEach((id, idx) => {
            map[id] = ewtResults[idx]?.estimatedWaitTimeSeconds;
          });
          setEwtByQueue(map);
        }
      } catch {
        if (!isCancelled()) {
          setLoadError(true);
        }
      } finally {
        if (!isCancelled()) {
          setRefreshing(false);
        }
      }
    },
    []
  );

  // Load workspace basics once per persona (deduplicated in api.ts; no StrictMode abort churn)
  useEffect(() => {
    if (!persona) return;
    let cancelled = false;
    loadWorkspaceBasics(persona, () => cancelled);
    return () => {
      cancelled = true;
    };
  }, [persona, loadWorkspaceBasics]);

  // Debounced External CRM customer search
  useEffect(() => {
    if (!persona) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const list = await api.listCustomers(searchQuery);
        if (cancelled) return;
        setCustomers(list);
        setSelectedCrmId((current) => {
          if (list.length === 0) return null;
          if (current && list.some((c) => c.crmId === current)) return current;
          return list[0].crmId;
        });
      } catch {
        if (!cancelled) {
          setLoadError(true);
        }
      }
    }, 150);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [persona, searchQuery]);

  // Profile (External CRM) & history (Genesys externalTag) for selected CRM ID
  useEffect(() => {
    if (!persona || !selectedCrmId) return;
    let cancelled = false;
    setLoadingCustomer(true);
    Promise.all([
      api.getCustomerProfile(selectedCrmId),
      api.getCustomerHistory(selectedCrmId, windowDays, channelFilter, queueFilter),
    ])
      .then(([profData, histData]) => {
        if (cancelled) return;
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
          setSummaries([]);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLoadError(true);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingCustomer(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [persona, selectedCrmId, windowDays, channelFilter, queueFilter]);

  // Conversation details, recordings & Agent Copilot summaries
  useEffect(() => {
    if (!persona || !selectedInteraction) return;
    let cancelled = false;
    const convId = selectedInteraction.conversationId;
    setLoadingConversation(true);
    Promise.all([
      api.getConversation(convId),
      api.getConversationRecordings(convId).catch(() => []),
      api.getConversationSummaries(convId).catch(() => ({ sessionSummaries: [] })),
    ])
      .then(([convData, recData, sumData]) => {
        if (cancelled) return;
        setConversation(convData);
        setRecordings(recData ?? []);
        setSummaries(sumData?.sessionSummaries ?? []);
      })
      .catch(() => {
        // leave prior detail intact on transient error
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingConversation(false);
        }
      });
    return () => {
      cancelled = true;
    };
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

  const clearFilters = useCallback(() => {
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
    conversation,
    recordings,
    summaries,
    addNote,
    refreshing,
    loadingCustomer,
    loadingConversation,
    loadError,
    refresh,
  };
}
