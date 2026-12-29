import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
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
} from "lucide-react";
import {
  ResponsiveGridLayout,
  useContainerWidth,
  type Layout,
} from "react-grid-layout";
import { api } from "./api";
import { AgentStatusWidget } from "./components/AgentStatusWidget";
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
        const validSet = new Set<string>(ALL_WIDGET_IDS);
        const layouts = parsed.layouts.filter((item) => validSet.has(item.i));
        const visible = parsed.visible.filter((id) => validSet.has(id));
        if (layouts.length > 0 && visible.length > 0) {
          return { layouts, visible, preset: parsed.preset };
        }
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
  const [detailsVisible, setDetailsVisible] = useState(false);

  // Active call screen-pop simulation
  const [screenPopActive, setScreenPopActive] = useState(false);
  const [recordingPaused, setRecordingPaused] = useState(false);
  const [callSeconds, setCallSeconds] = useState(0);

  const [layoutState, setLayoutState] = useState<StoredLayoutState>(() =>
    loadStoredLayout(persona?.defaultPreset ?? "agent-focus")
  );

  // Domain state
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
  const [loadError, setLoadError] = useState(false);

  const { width, containerRef, mounted } = useContainerWidth({ initialWidth: 1360 });

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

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

  // Keyboard shortcuts: / focuses customer search, e toggles layout edit, arrows cycle history rows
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

  const loadWorkspaceBasics = useCallback(async (activePersona: MockPersona) => {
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
        setObservations(obsData);
        const map: Record<string, number | undefined> = {};
        ids.forEach((id, idx) => {
          map[id] = ewtResults[idx]?.estimatedWaitTimeSeconds;
        });
        setEwtByQueue(map);
      }
    } catch {
      setLoadError(true);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!persona) return;
    loadWorkspaceBasics(persona);
  }, [persona, loadWorkspaceBasics]);

  // External CRM customer search
  useEffect(() => {
    if (!persona) return;
    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        const list = await api.listCustomers(searchQuery);
        if (!active) return;
        setCustomers(list);
        if (list.length > 0 && (!selectedCrmId || !list.some((c) => c.crmId === selectedCrmId))) {
          setSelectedCrmId(list[0].crmId);
        }
      } catch {
        if (active) setLoadError(true);
      }
    }, 150);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [persona, searchQuery, selectedCrmId]);

  // Profile (External CRM) & history (Genesys externalTag) for selected CRM ID
  useEffect(() => {
    if (!persona || !selectedCrmId) return;
    let active = true;
    Promise.all([
      api.getCustomerProfile(selectedCrmId),
      api.getCustomerHistory(selectedCrmId, windowDays, channelFilter, queueFilter),
    ])
      .then(([profData, histData]) => {
        if (!active) return;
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
      .catch(() => {
        if (active) setLoadError(true);
      });
    return () => {
      active = false;
    };
  }, [persona, selectedCrmId, windowDays, channelFilter, queueFilter]);

  // Conversation details + recordings
  useEffect(() => {
    if (!persona || !selectedInteraction) return;
    let active = true;
    Promise.all([
      api.getConversation(selectedInteraction.conversationId),
      api.getConversationRecordings(selectedInteraction.conversationId),
    ])
      .then(([convData, recData]) => {
        if (!active) return;
        setConversation(convData);
        setRecordings(recData ?? []);
      })
      .catch(() => {
        // leave prior detail intact
      });
    return () => {
      active = false;
    };
  }, [persona, selectedInteraction]);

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
    setSelectedCrmId("CRM-10482");
    setChannelFilter("all");
    setQueueFilter("all");
    setRecordingPaused(false);
    setCallSeconds(14);
    setScreenPopActive(true);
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

  const visibleLayoutItems = useMemo(
    () => layoutState.layouts.filter((item) => layoutState.visible.includes(item.i)),
    [layoutState]
  );

  const selectedCustomerName = profile?.customer
    ? fullName(profile.customer.firstName, profile.customer.lastName)
    : undefined;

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
            customers={customers}
            selectedCrmId={selectedCrmId}
            onSelectCustomer={setSelectedCrmId}
            profile={profile}
            history={history}
            detailsVisible={detailsVisible}
            onToggleDetails={() => setDetailsVisible((v) => !v)}
          />
        );
      case "contact-history":
        return (
          <ContactHistoryWidget
            contactName={selectedCustomerName ?? "customer"}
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
            customerName={selectedCustomerName}
            interaction={selectedInteraction}
            conversation={conversation}
            recordings={recordings}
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
            <span>Agent Workspace</span>
          </div>
          <span className="env-pill">
            <span className="env-dot" aria-hidden="true" />
            {org?.name ?? "Acme Contact Center"}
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
            title="Refresh"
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
            <strong>Inbound Call · Sofia Mendes</strong>
            <span className="badge badge-slate mono">CRM-10482</span>
            <span className="badge badge-teal">Topic: SEPA Limit Increase</span>
            <span className="badge badge-emerald">
              <ShieldCheck size={11} /> Verified (MFA)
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
              onClick={() => setRecordingPaused((p) => !p)}
            >
              {recordingPaused ? <PlayCircle size={13} /> : <PauseCircle size={13} />}
              {recordingPaused ? "Resume Recording" : "Pause Recording (PCI)"}
            </button>
            <button
              type="button"
              className="btn btn-sm btn-danger"
              onClick={() => setScreenPopActive(false)}
            >
              <PhoneOff size={13} /> End Call
            </button>
          </div>
        </div>
      )}

      {editMode && (
        <div className="edit-banner">
          <span style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", fontWeight: 500 }}>
            <LayoutGrid size={14} />
            Drag widgets by their grip handle or resize from the bottom-right corner. Your layout is saved automatically.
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

      {loadError && (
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
          Unable to load workspace data. Please try refreshing.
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
