import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  ExternalLink,
  Eye,
  GripHorizontal,
  Headset,
  LayoutGrid,
  LogOut,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react";
import {
  ResponsiveGridLayout,
  useContainerWidth,
  type Layout,
} from "react-grid-layout";
import { api, SWAGGER_URL } from "./api";
import { AgentStatusWidget } from "./components/AgentStatusWidget";
import { CacheTelemetryWidget } from "./components/CacheTelemetryWidget";
import { ContactHistoryWidget } from "./components/ContactHistoryWidget";
import { ConversationInspectorWidget } from "./components/ConversationInspectorWidget";
import { CustomerProfileWidget } from "./components/CustomerProfileWidget";
import { LoginView } from "./components/LoginView";
import { QueueHealthWidget } from "./components/QueueHealthWidget";
import {
  ALL_WIDGET_IDS,
  LAYOUT_PRESETS,
  LAYOUT_STORAGE_KEY,
  MOCK_PERSONAS,
  PERSONA_STORAGE_KEY,
  WIDGET_CATALOG,
} from "./layouts";
import type {
  ContactHistoryResponse,
  ContactProfileResponse,
  EnrichedInteraction,
  GenesysCacheStats,
  GenesysConversation,
  GenesysExternalContact,
  GenesysOrganization,
  GenesysQueue,
  GenesysRecording,
  GenesysRoutingSkill,
  GenesysRoutingStatus,
  GenesysUser,
  GenesysUserPresence,
  GridItemLayout,
  MockPersona,
  PresetId,
  QueueObservationResponse,
  WidgetId,
} from "./types";

interface StoredLayoutState {
  layouts: GridItemLayout[];
  visible: WidgetId[];
  preset: PresetId;
}

function loadStoredLayout(fallbackPreset: PresetId): StoredLayoutState {
  try {
    const raw = localStorage.getItem(LAYOUT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StoredLayoutState;
      if (Array.isArray(parsed.layouts) && Array.isArray(parsed.visible)) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  return {
    layouts: LAYOUT_PRESETS[fallbackPreset].layouts,
    visible: [...ALL_WIDGET_IDS],
    preset: fallbackPreset,
  };
}

function loadPersona(): MockPersona | null {
  try {
    const id = sessionStorage.getItem(PERSONA_STORAGE_KEY);
    if (!id) return null;
    return MOCK_PERSONAS.find((p) => p.userId === id) ?? null;
  } catch {
    return null;
  }
}

export default function App() {
  const [persona, setPersona] = useState<MockPersona | null>(() => loadPersona());
  const [editMode, setEditMode] = useState(false);
  const [showWidgetPicker, setShowWidgetPicker] = useState(false);

  const [layoutState, setLayoutState] = useState<StoredLayoutState>(() =>
    loadStoredLayout(persona?.defaultPreset ?? "agent-focus")
  );

  // Domain state
  const [org, setOrg] = useState<GenesysOrganization | null>(null);
  const [queues, setQueues] = useState<GenesysQueue[]>([]);
  const [ewtByQueue, setEwtByQueue] = useState<Record<string, number | undefined>>({});
  const [observations, setObservations] = useState<QueueObservationResponse | null>(null);
  const [cacheStats, setCacheStats] = useState<GenesysCacheStats[]>([]);

  const [agentUser, setAgentUser] = useState<GenesysUser | null>(null);
  const [agentPresence, setAgentPresence] = useState<GenesysUserPresence | null>(null);
  const [agentRoutingStatus, setAgentRoutingStatus] = useState<GenesysRoutingStatus | null>(null);
  const [agentQueues, setAgentQueues] = useState<GenesysQueue[]>([]);
  const [agentSkills, setAgentSkills] = useState<GenesysRoutingSkill[]>([]);

  const [searchQuery, setSearchQuery] = useState("");
  const [contacts, setContacts] = useState<GenesysExternalContact[]>([]);
  const [selectedContactId, setSelectedContactId] = useState<string | null>(null);
  const [profile, setProfile] = useState<ContactProfileResponse | null>(null);
  const [history, setHistory] = useState<ContactHistoryResponse | null>(null);

  const [channelFilter, setChannelFilter] = useState("all");
  const [queueFilter, setQueueFilter] = useState("all");
  const [windowDays, setWindowDays] = useState(30);

  const [selectedInteraction, setSelectedInteraction] = useState<EnrichedInteraction | null>(null);
  const [conversation, setConversation] = useState<GenesysConversation | null>(null);
  const [recordings, setRecordings] = useState<GenesysRecording[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const { width, containerRef, mounted } = useContainerWidth({ initialWidth: 1360 });

  useEffect(() => {
    try {
      localStorage.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(layoutState));
    } catch {
      // ignore
    }
  }, [layoutState]);

  const refreshCacheStats = useCallback(async () => {
    try {
      const res = await api.getCacheStats();
      setCacheStats(res.data);
    } catch {
      // non-fatal
    }
  }, []);

  const loadWorkspaceBasics = useCallback(async (activePersona: MockPersona) => {
    setRefreshing(true);
    setApiError(null);
    try {
      const [orgRes, queuesRes, userRes, presRes, rStatusRes, uQueuesRes, uSkillsRes] =
        await Promise.all([
          api.getOrganization(),
          api.listAllQueues(),
          api.getUser(activePersona.userId),
          api.getUserPresence(activePersona.userId),
          api.getUserRoutingStatus(activePersona.userId),
          api.getUserQueues(activePersona.userId),
          api.getUserSkills(activePersona.userId),
        ]);
      setOrg(orgRes.data);
      setQueues(queuesRes.data);
      setAgentUser(userRes.data);
      setAgentPresence(presRes.data);
      setAgentRoutingStatus(rStatusRes.data);
      setAgentQueues(uQueuesRes.data.entities ?? []);
      setAgentSkills(uSkillsRes.data.entities ?? []);

      if (queuesRes.data.length > 0) {
        const ids = queuesRes.data.map((q) => q.id);
        const [obsRes, ...ewtResults] = await Promise.all([
          api.queryQueueObservations(ids),
          ...ids.map((id) => api.getQueueEwt(id)),
        ]);
        setObservations(obsRes.data);
        const map: Record<string, number | undefined> = {};
        ids.forEach((id, idx) => {
          map[id] = ewtResults[idx]?.data.estimatedWaitTimeSeconds;
        });
        setEwtByQueue(map);
      }
      await refreshCacheStats();
    } catch (e) {
      setApiError(e instanceof Error ? e.message : "Failed to load Genesys workspace data");
    } finally {
      setRefreshing(false);
    }
  }, [refreshCacheStats]);

  useEffect(() => {
    if (!persona) return;
    loadWorkspaceBasics(persona);
  }, [persona, loadWorkspaceBasics]);

  // Contact search
  useEffect(() => {
    if (!persona) return;
    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        const res = await api.listContacts(searchQuery);
        if (!active) return;
        const list = res.data.entities ?? [];
        setContacts(list);
        if (list.length > 0 && (!selectedContactId || !list.some((c) => c.id === selectedContactId))) {
          setSelectedContactId(list[0].id);
        }
        await refreshCacheStats();
      } catch (e) {
        if (active) setApiError(e instanceof Error ? e.message : "Contact search failed");
      }
    }, 150);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [persona, searchQuery, selectedContactId, refreshCacheStats]);

  // Profile & history for selected contact
  useEffect(() => {
    if (!persona || !selectedContactId) return;
    let active = true;
    Promise.all([
      api.getContactProfile(selectedContactId),
      api.getContactHistory(selectedContactId, windowDays, channelFilter, queueFilter),
    ])
      .then(([profRes, histRes]) => {
        if (!active) return;
        setProfile(profRes.data);
        setHistory(histRes.data);
        const rows = histRes.data.interactions ?? [];
        if (rows.length > 0) {
          setSelectedInteraction((prev) =>
            prev && rows.some((r) => r.conversationId === prev.conversationId) ? prev : rows[0]
          );
        } else {
          setSelectedInteraction(null);
          setConversation(null);
          setRecordings([]);
        }
        refreshCacheStats();
      })
      .catch((e) => {
        if (active) setApiError(e instanceof Error ? e.message : "Failed to load contact history");
      });
    return () => {
      active = false;
    };
  }, [persona, selectedContactId, windowDays, channelFilter, queueFilter, refreshCacheStats]);

  // Conversation detail + recordings
  useEffect(() => {
    if (!persona || !selectedInteraction) return;
    let active = true;
    Promise.all([
      api.getConversation(selectedInteraction.conversationId),
      api.getConversationRecordings(selectedInteraction.conversationId),
    ])
      .then(([convRes, recRes]) => {
        if (!active) return;
        setConversation(convRes.data);
        setRecordings(recRes.data ?? []);
        refreshCacheStats();
      })
      .catch(() => {
        // leave prior detail clear
      });
    return () => {
      active = false;
    };
  }, [persona, selectedInteraction, refreshCacheStats]);

  const handleLogin = (chosen: MockPersona) => {
    sessionStorage.setItem(PERSONA_STORAGE_KEY, chosen.userId);
    setPersona(chosen);
    setLayoutState({
      layouts: LAYOUT_PRESETS[chosen.defaultPreset].layouts,
      visible: [...ALL_WIDGET_IDS],
      preset: chosen.defaultPreset,
    });
  };

  const handleLogout = () => {
    sessionStorage.removeItem(PERSONA_STORAGE_KEY);
    setPersona(null);
    setEditMode(false);
    setShowWidgetPicker(false);
  };

  const applyPreset = (preset: PresetId) => {
    setLayoutState({
      layouts: LAYOUT_PRESETS[preset].layouts.map((item) => ({ ...item })),
      visible: [...ALL_WIDGET_IDS],
      preset,
    });
  };

  const toggleWidget = (id: WidgetId) => {
    setLayoutState((prev) => {
      const exists = prev.visible.includes(id);
      if (exists && prev.visible.length === 1) return prev;
      return {
        ...prev,
        visible: exists ? prev.visible.filter((w) => w !== id) : [...prev.visible, id],
      };
    });
  };

  const handleLayoutChange = (nextLayout: Layout) => {
    if (!editMode) return;
    setLayoutState((prev) => {
      const byId = new Map<string, GridItemLayout>();
      prev.layouts.forEach((l) => byId.set(l.i, l));
      nextLayout.forEach((item) => {
        const prevItem = byId.get(item.i);
        if (prevItem) {
          byId.set(item.i, {
            ...prevItem,
            x: item.x,
            y: item.y,
            w: item.w,
            h: item.h,
          });
        }
      });
      return { ...prev, layouts: Array.from(byId.values()) };
    });
  };

  const handleEvictCache = async (cacheName: string) => {
    await api.evictCache(cacheName);
    await refreshCacheStats();
  };

  const visibleLayoutItems = useMemo(
    () => layoutState.layouts.filter((item) => layoutState.visible.includes(item.i)),
    [layoutState]
  );

  if (!persona) {
    return <LoginView onLogin={handleLogin} />;
  }

  const renderWidgetContent = (id: WidgetId) => {
    switch (id) {
      case "customer-profile":
        return (
          <CustomerProfileWidget
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            contacts={contacts}
            selectedContactId={selectedContactId}
            onSelectContact={setSelectedContactId}
            profile={profile}
            history={history}
          />
        );
      case "contact-history":
        return (
          <ContactHistoryWidget
            history={history}
            queues={queues}
            selectedConversationId={selectedInteraction?.conversationId ?? null}
            onSelectConversation={setSelectedInteraction}
            channelFilter={channelFilter}
            onChannelFilterChange={setChannelFilter}
            queueFilter={queueFilter}
            onQueueFilterChange={setQueueFilter}
            windowDays={windowDays}
            onWindowDaysChange={setWindowDays}
          />
        );
      case "conversation-inspector":
        return (
          <ConversationInspectorWidget
            interaction={selectedInteraction}
            conversation={conversation}
            recordings={recordings}
            onSaved={refreshCacheStats}
          />
        );
      case "agent-status":
        return (
          <AgentStatusWidget
            user={agentUser}
            presence={agentPresence}
            routingStatus={agentRoutingStatus}
            queues={agentQueues}
            skills={agentSkills}
          />
        );
      case "queue-health":
        return (
          <QueueHealthWidget
            queues={queues}
            ewtByQueue={ewtByQueue}
            observations={observations}
          />
        );
      case "cache-telemetry":
        return <CacheTelemetryWidget stats={cacheStats} onEvictOne={handleEvictCache} />;
    }
  };

  return (
    <div className={`app-shell${editMode ? " editing" : ""}`}>
      <header className="topbar">
        <div className="topbar-left">
          <div className="topbar-brand">
            <span className="brand-mark" aria-hidden="true">
              <Headset size={15} />
            </span>
            <span>Contact History Workspace</span>
          </div>
          <span className="env-pill">
            <span className="env-dot" aria-hidden="true" />
            {org?.domain ?? "mypurecloud.ie"}
          </span>
        </div>

        <div className="topbar-right">
          <a
            className="btn btn-sm"
            href={SWAGGER_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            OpenAPI <ExternalLink size={12} />
          </a>

          <button
            type="button"
            className={`btn btn-sm${editMode ? " btn-primary" : ""}`}
            onClick={() => {
              const next = !editMode;
              setEditMode(next);
              if (!next) setShowWidgetPicker(false);
            }}
          >
            <SlidersHorizontal size={13} />
            {editMode ? "Done Editing" : "Customize Layout"}
          </button>

          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setShowWidgetPicker((v) => !v)}
            aria-expanded={showWidgetPicker}
          >
            <Eye size={13} />
            Widgets ({layoutState.visible.length}/{ALL_WIDGET_IDS.length})
          </button>

          <button
            type="button"
            className="btn btn-sm"
            onClick={() => loadWorkspaceBasics(persona)}
            disabled={refreshing}
            title="Refresh live data"
          >
            <RefreshCw size={13} />
          </button>

          <span className="persona-chip">
            <span className="avatar accent sm">
              {persona.name
                .split(" ")
                .map((x) => x[0])
                .join("")}
            </span>
            <span>{persona.name}</span>
          </span>

          <button type="button" className="btn btn-sm btn-ghost" onClick={handleLogout} title="Sign out">
            <LogOut size={13} />
          </button>
        </div>
      </header>

      {editMode && (
        <div className="edit-banner">
          <span style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", fontWeight: 500 }}>
            <LayoutGrid size={14} />
            Drag widgets by their grip handle, resize from the bottom-right corner. Saved automatically to localStorage.
          </span>
          <div className="preset-group">
            {(Object.keys(LAYOUT_PRESETS) as PresetId[]).map((pid) => (
              <button
                key={pid}
                type="button"
                className={`btn btn-sm${layoutState.preset === pid ? " btn-primary" : ""}`}
                onClick={() => applyPreset(pid)}
              >
                {LAYOUT_PRESETS[pid].label}
              </button>
            ))}
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => applyPreset(persona.defaultPreset)}
              title="Reset layout"
            >
              <RotateCcw size={12} /> Reset
            </button>
          </div>
        </div>
      )}

      {showWidgetPicker && (
        <section className="widget-picker-panel" aria-label="Toggle dashboard widgets">
          <div className="widget-picker-header">
            <span>Show / Hide Widgets</span>
            <button type="button" className="btn btn-sm" onClick={() => setShowWidgetPicker(false)}>
              Close
            </button>
          </div>
          <div className="widget-picker-grid">
            {ALL_WIDGET_IDS.map((id) => {
              const checked = layoutState.visible.includes(id);
              return (
                <label key={id} className={`picker-item${checked ? " active" : ""}`}>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleWidget(id)}
                  />
                  <span>
                    <strong style={{ display: "block" }}>{WIDGET_CATALOG[id].label}</strong>
                    <span style={{ color: "var(--text-secondary)", fontSize: "0.73rem" }}>
                      {WIDGET_CATALOG[id].description}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        </section>
      )}

      {apiError && (
        <div
          style={{
            margin: "0.75rem 1.25rem 0",
            padding: "0.6rem 0.85rem",
            background: "var(--rose-soft)",
            border: "1px solid #fecdd3",
            borderRadius: "var(--radius-sm)",
            color: "#9f1239",
            fontSize: "0.82rem",
          }}
        >
          <Activity size={13} style={{ verticalAlign: "-2px", marginRight: "0.4rem" }} />
          Backend API error: {apiError}
        </div>
      )}

      <main className="dashboard-main" ref={containerRef}>
        {mounted && (
          <ResponsiveGridLayout
            width={width}
            breakpoints={{ lg: 1200, md: 900, sm: 640 }}
            cols={{ lg: 12, md: 10, sm: 6 }}
            rowHeight={34}
            margin={[12, 12]}
            containerPadding={[0, 0]}
            layouts={{ lg: visibleLayoutItems }}
            dragConfig={{ enabled: editMode, handle: ".widget-drag-handle" }}
            resizeConfig={{ enabled: editMode, handles: ["se"] }}
            onLayoutChange={handleLayoutChange}
          >
            {visibleLayoutItems.map((item) => (
              <div key={item.i}>
                <section className="widget-card" aria-label={WIDGET_CATALOG[item.i].label}>
                  <div className="widget-header">
                    <div className="widget-title-wrap">
                      {editMode && (
                        <span className="widget-drag-handle" title="Drag to move">
                          <GripHorizontal size={15} />
                        </span>
                      )}
                      <h2>{WIDGET_CATALOG[item.i].label}</h2>
                    </div>
                  </div>
                  <div className="widget-body">{renderWidgetContent(item.i)}</div>
                </section>
              </div>
            ))}
          </ResponsiveGridLayout>
        )}
      </main>
    </div>
  );
}
