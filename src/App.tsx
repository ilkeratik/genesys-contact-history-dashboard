import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  ExternalLink,
  Eye,
  GripHorizontal,
  Headset,
  LayoutGrid,
  LogOut,
  Moon,
  PauseCircle,
  PhoneIncoming,
  PhoneOff,
  PlayCircle,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  Terminal,
  Trash2,
} from "lucide-react";
import {
  ResponsiveGridLayout,
  useContainerWidth,
  type Layout,
} from "react-grid-layout";
import { api, clearTrace, recordAuditEvent, subscribeTrace, SWAGGER_URL } from "./api";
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
  ApiTraceEntry,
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
import { formatCompactSec, fullName } from "./utils/format";

const THEME_STORAGE_KEY = "genesys-dashboard-theme-v1";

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

function loadTheme(): "light" | "dark" {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

export default function App() {
  const [persona, setPersona] = useState<MockPersona | null>(() => loadPersona());
  const [theme, setTheme] = useState<"light" | "dark">(() => loadTheme());
  const [editMode, setEditMode] = useState(false);
  const [showWidgetPicker, setShowWidgetPicker] = useState(false);
  const [showTrace, setShowTrace] = useState(false);
  const [piiRevealed, setPiiRevealed] = useState(false);

  // Screen-pop simulator
  const [screenPopActive, setScreenPopActive] = useState(false);
  const [recordingPaused, setRecordingPaused] = useState(false);
  const [callSeconds, setCallSeconds] = useState(0);

  // Live API & audit trace
  const [traceEntries, setTraceEntries] = useState<ApiTraceEntry[]>([]);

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
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => subscribeTrace(setTraceEntries), []);

  useEffect(() => {
    try {
      localStorage.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(layoutState));
    } catch {
      // ignore
    }
  }, [layoutState]);

  useEffect(() => {
    if (!screenPopActive) return;
    const id = window.setInterval(() => setCallSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [screenPopActive]);

  // Keyboard shortcuts: / focuses contact search, e toggles layout edit, arrows cycle history rows
  useEffect(() => {
    if (!persona) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing =
        target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT");
      if (typing) return;
      if (e.key === "/") {
        e.preventDefault();
        document.getElementById("contact-search")?.focus();
      } else if (e.key === "e" || e.key === "E") {
        setEditMode((v) => !v);
      } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        const rows = history?.interactions ?? [];
        if (rows.length === 0) return;
        e.preventDefault();
        const curIdx = rows.findIndex((r) => r.conversationId === selectedInteraction?.conversationId);
        const nextIdx =
          e.key === "ArrowDown"
            ? Math.min(rows.length - 1, curIdx + 1)
            : Math.max(0, curIdx - 1);
        setSelectedInteraction(rows[nextIdx]);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [persona, history, selectedInteraction]);

  const refreshCacheStats = useCallback(async () => {
    try {
      const res = await api.getCacheStats();
      setCacheStats(res.data);
    } catch {
      // non-fatal
    }
  }, []);

  const loadWorkspaceBasics = useCallback(
    async (activePersona: MockPersona) => {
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
    },
    [refreshCacheStats]
  );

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
    setScreenPopActive(false);
  };

  const handleSimulateScreenPop = () => {
    setSelectedContactId("c-9001");
    setChannelFilter("all");
    setQueueFilter("all");
    setRecordingPaused(false);
    setCallSeconds(14);
    setScreenPopActive(true);
    recordAuditEvent("SCREEN_POP", "Inbound call from Sofia Mendes (c-9001) · IVR: sepa_limit_increase");
  };

  const handleToggleRecording = () => {
    const next = !recordingPaused;
    setRecordingPaused(next);
    recordAuditEvent(next ? "PCI_PAUSE_REC" : "PCI_RESUME_REC", "conv-5001 (active voice call)");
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

  const selectedContactName = profile?.contact
    ? fullName(profile.contact.firstName, profile.contact.lastName)
    : "contact";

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
            piiRevealed={piiRevealed}
            onTogglePiiReveal={() => setPiiRevealed((v) => !v)}
          />
        );
      case "contact-history":
        return (
          <ContactHistoryWidget
            contactName={selectedContactName}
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
          <button
            type="button"
            className={`btn btn-sm${screenPopActive ? " btn-primary" : ""}`}
            onClick={screenPopActive ? () => setScreenPopActive(false) : handleSimulateScreenPop}
          >
            <PhoneIncoming size={13} />
            {screenPopActive ? "End Call" : "Simulate Call"}
          </button>

          <button
            type="button"
            className={`btn btn-sm${showTrace ? " btn-primary" : ""}`}
            onClick={() => setShowTrace((v) => !v)}
            aria-expanded={showTrace}
          >
            <Terminal size={13} />
            API Trace ({traceEntries.length})
          </button>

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
            className="btn btn-sm btn-ghost"
            onClick={() => setTheme((t) => (t === "light" ? "dark" : "light"))}
            title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
            aria-label="Toggle color theme"
          >
            {theme === "light" ? <Moon size={14} /> : <Sun size={14} />}
          </button>

          <button
            type="button"
            className="btn btn-sm btn-ghost"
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

      {screenPopActive && (
        <div className={`screenpop-bar${recordingPaused ? " paused" : ""}`} role="status">
          <div className="screenpop-meta">
            <span className="pulse-dot" aria-hidden="true" />
            <strong>Inbound Voice · Sofia Mendes</strong>
            <span className="badge badge-teal">IVR: SEPA Limit Increase</span>
            <span className="badge badge-emerald">
              <ShieldCheck size={11} /> MFA Verified
            </span>
            <span className="mono tabular" style={{ fontWeight: 600 }}>
              {formatCompactSec(callSeconds * 1000)}
            </span>
            {recordingPaused && <span className="badge badge-amber">Recording Paused · PCI Mode</span>}
          </div>
          <div style={{ display: "flex", gap: "0.4rem", alignItems: "center" }}>
            <button
              type="button"
              className={`btn btn-sm${recordingPaused ? " btn-amber" : ""}`}
              onClick={handleToggleRecording}
            >
              {recordingPaused ? <PlayCircle size={13} /> : <PauseCircle size={13} />}
              {recordingPaused ? "Resume Recording" : "Pause Recording (PCI)"}
            </button>
            <button
              type="button"
              className="btn btn-sm btn-danger"
              onClick={() => setScreenPopActive(false)}
            >
              <PhoneOff size={13} /> End
            </button>
          </div>
        </div>
      )}

      {editMode && (
        <div className="edit-banner">
          <span style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", fontWeight: 500 }}>
            <LayoutGrid size={14} />
            Drag widgets by their grip handle, resize from the bottom-right corner. Saved to localStorage (shortcut: E).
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
                  <input type="checkbox" checked={checked} onChange={() => toggleWidget(id)} />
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

      {showTrace && (
        <section className="trace-drawer" aria-label="Live API and audit trace">
          <div className="trace-header">
            <h2>Live API &amp; Audit Trace ({traceEntries.length} events · X-Correlation-Id)</h2>
            <div style={{ display: "flex", gap: "0.35rem" }}>
              <button type="button" className="btn btn-sm btn-ghost" onClick={clearTrace}>
                <Trash2 size={12} /> Clear
              </button>
              <button type="button" className="btn btn-sm" onClick={() => setShowTrace(false)}>
                Close
              </button>
            </div>
          </div>
          <div className="trace-list">
            {traceEntries.map((entry) => (
              <div key={entry.id} className="trace-row">
                <span style={{ color: "var(--text-muted)" }}>{entry.timestamp}</span>
                <span
                  className={`badge ${
                    entry.kind === "audit"
                      ? "badge-amber"
                      : entry.method === "PATCH"
                        ? "badge-blue"
                        : entry.method === "DELETE"
                          ? "badge-rose"
                          : "badge-teal"
                  }`}
                >
                  {entry.method}
                </span>
                <span className="trace-path" title={entry.path}>
                  {entry.path}
                </span>
                <span className="tabular" style={{ textAlign: "right" }}>
                  {entry.status}
                </span>
                <span className="tabular" style={{ textAlign: "right", color: "var(--text-secondary)" }}>
                  {entry.kind === "audit" ? "—" : `${entry.elapsedMs}ms`}
                </span>
                <span className="trace-cid" title={entry.correlationId ?? ""}>
                  {entry.correlationId ?? "local-audit"}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {apiError && (
        <div
          style={{
            margin: "0.75rem 1.25rem 0",
            padding: "0.6rem 0.85rem",
            background: "var(--rose-soft)",
            border: "1px solid var(--rose-border)",
            borderRadius: "var(--radius-sm)",
            color: "var(--rose)",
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
