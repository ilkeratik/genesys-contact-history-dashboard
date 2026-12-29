import { useCallback, useState } from "react";
import { Activity, Clock, FileText, Gauge, Headset, UserCircle2 } from "lucide-react";
import { ResponsiveGridLayout, useContainerWidth } from "react-grid-layout";
import { AgentStatusWidget } from "./components/AgentStatusWidget";
import { ContactHistoryWidget } from "./components/ContactHistoryWidget";
import { ConversationInspectorWidget } from "./components/ConversationInspectorWidget";
import { CustomerProfileWidget } from "./components/CustomerProfileWidget";
import { LayoutToolbar } from "./components/layout/LayoutToolbar";
import { ScreenPopBar } from "./components/layout/ScreenPopBar";
import { Topbar } from "./components/layout/Topbar";
import { LoginView } from "./components/LoginView";
import { QueueHealthWidget } from "./components/QueueHealthWidget";
import { ShortcutsModal } from "./components/ui/ShortcutsModal";
import { WidgetCard } from "./components/ui/WidgetCard";
import { useCallSimulation } from "./hooks/useCallSimulation";
import { useDashboardLayout } from "./hooks/useDashboardLayout";
import { useKeyboardShortcuts } from "./hooks/useKeyboardShortcuts";
import { useTheme } from "./hooks/useTheme";
import { useWorkspaceData } from "./hooks/useWorkspaceData";
import { MOCK_PERSONAS, PERSONA_STORAGE_KEY, WIDGET_CATALOG } from "./layouts";
import type { MockPersona, WidgetId } from "./types";
import { fullName } from "./utils/format";

function loadPersona(): MockPersona | null {
  try {
    const id = sessionStorage.getItem(PERSONA_STORAGE_KEY);
    if (!id) return null;
    return MOCK_PERSONAS.find((p) => p.userId === id) ?? null;
  } catch {
    return null;
  }
}

const WIDGET_ICONS: Record<WidgetId, React.ReactNode> = {
  "customer-profile": <UserCircle2 size={14} />,
  "contact-history": <Clock size={14} />,
  "conversation-inspector": <FileText size={14} />,
  "agent-status": <Headset size={14} />,
  "queue-health": <Gauge size={14} />,
};

export default function App() {
  const [persona, setPersona] = useState<MockPersona | null>(() => loadPersona());
  const [detailsVisible, setDetailsVisible] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  const { theme, toggleTheme } = useTheme();
  const call = useCallSimulation();
  const layout = useDashboardLayout(persona?.defaultPreset ?? "agent-focus");
  const data = useWorkspaceData(persona);
  const { width, containerRef, mounted } = useContainerWidth({ initialWidth: 1360 });

  const handleEscape = useCallback(() => {
    if (shortcutsOpen) {
      setShortcutsOpen(false);
    } else if (layout.showWidgetPicker) {
      layout.setShowWidgetPicker(false);
    }
  }, [shortcutsOpen, layout]);

  useKeyboardShortcuts({
    enabled: Boolean(persona),
    onToggleEditMode: layout.toggleEditMode,
    onStepHistory: data.stepHistory,
    onToggleShortcuts: () => setShortcutsOpen((open) => !open),
    onEscape: handleEscape,
  });

  const handleLogin = (chosen: MockPersona) => {
    sessionStorage.setItem(PERSONA_STORAGE_KEY, chosen.userId);
    setPersona(chosen);
    layout.applyPreset(chosen.defaultPreset);
  };

  const handleLogout = () => {
    sessionStorage.removeItem(PERSONA_STORAGE_KEY);
    setPersona(null);
    layout.setEditMode(false);
    layout.setShowWidgetPicker(false);
    setShortcutsOpen(false);
    call.endCall();
  };

  const handleToggleCall = () => {
    if (call.active) {
      call.endCall();
    } else {
      data.focusCustomer("CRM-10482");
      call.startCall(14);
    }
  };

  if (!persona) {
    return <LoginView onLogin={handleLogin} />;
  }

  const selectedCustomerName = data.profile?.customer
    ? fullName(data.profile.customer.firstName, data.profile.customer.lastName)
    : undefined;

  const renderWidget = (id: WidgetId) => {
    switch (id) {
      case "customer-profile":
        return (
          <CustomerProfileWidget
            searchQuery={data.searchQuery}
            onSearchChange={data.setSearchQuery}
            customers={data.customers}
            selectedCrmId={data.selectedCrmId}
            onSelectCustomer={data.setSelectedCrmId}
            profile={data.profile}
            history={data.history}
            loading={data.loadingCustomer}
            detailsVisible={detailsVisible}
            onToggleDetails={() => setDetailsVisible((v) => !v)}
            onAddNote={data.addNote}
          />
        );
      case "contact-history":
        return (
          <ContactHistoryWidget
            contactName={selectedCustomerName ?? "customer"}
            history={data.history}
            queues={data.queues}
            loading={data.loadingCustomer}
            selectedConversationId={data.selectedInteraction?.conversationId ?? null}
            onSelectConversation={data.setSelectedInteraction}
            channelFilter={data.channelFilter}
            onChannelFilterChange={data.setChannelFilter}
            queueFilter={data.queueFilter}
            onQueueFilterChange={data.setQueueFilter}
            onClearFilters={data.clearFilters}
            windowDays={data.windowDays}
            onWindowDaysChange={data.setWindowDays}
          />
        );
      case "conversation-inspector":
        return (
          <ConversationInspectorWidget
            customerName={selectedCustomerName}
            interaction={data.selectedInteraction}
            conversation={data.conversation}
            recordings={data.recordings}
            loading={data.loadingConversation}
          />
        );
      case "agent-status":
        return (
          <AgentStatusWidget
            user={data.agentUser}
            presence={data.agentPresence}
            routingStatus={data.agentRoutingStatus}
            queues={data.agentQueues}
            skills={data.agentSkills}
          />
        );
      case "queue-health":
        return (
          <QueueHealthWidget
            queues={data.queues}
            ewtByQueue={data.ewtByQueue}
            observations={data.observations}
            selectedQueueId={data.queueFilter}
            onSelectQueue={data.setQueueFilter}
          />
        );
    }
  };

  return (
    <div className={`app-shell${layout.editMode ? " editing" : ""}`}>
      <Topbar
        orgName={data.org?.name ?? "Acme Contact Center"}
        persona={persona}
        theme={theme}
        editMode={layout.editMode}
        showWidgetPicker={layout.showWidgetPicker}
        visibleCount={layout.layoutState.visible.length}
        refreshing={data.refreshing}
        callActive={call.active}
        onToggleCall={handleToggleCall}
        onToggleEditMode={layout.toggleEditMode}
        onToggleWidgetPicker={() => layout.setShowWidgetPicker((v) => !v)}
        onToggleShortcuts={() => setShortcutsOpen(true)}
        onToggleTheme={toggleTheme}
        onRefresh={data.refresh}
        onLogout={handleLogout}
      />

      {call.active && (
        <ScreenPopBar
          callerName="Sofia Mendes"
          crmId="CRM-10482"
          topic="SEPA Limit Increase"
          callSeconds={call.callSeconds}
          recordingPaused={call.recordingPaused}
          onTogglePause={call.togglePause}
          onEndCall={call.endCall}
        />
      )}

      <LayoutToolbar
        editMode={layout.editMode}
        showWidgetPicker={layout.showWidgetPicker}
        activePreset={layout.layoutState.preset}
        defaultPreset={persona.defaultPreset}
        visibleWidgets={layout.layoutState.visible}
        onApplyPreset={layout.applyPreset}
        onToggleWidget={layout.toggleWidget}
        onClosePicker={() => layout.setShowWidgetPicker(false)}
      />

      {data.loadError && (
        <div className="workspace-error-banner" role="alert">
          <Activity size={13} />
          <span>Unable to load workspace data. Please try refreshing.</span>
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
            layouts={{ lg: layout.visibleLayoutItems }}
            dragConfig={{ enabled: layout.editMode, handle: ".widget-drag-handle" }}
            resizeConfig={{ enabled: layout.editMode, handles: ["se"] }}
            onLayoutChange={layout.handleLayoutChange}
          >
            {layout.visibleLayoutItems.map((item) => (
              <div key={item.i}>
                <WidgetCard
                  title={WIDGET_CATALOG[item.i].label}
                  icon={WIDGET_ICONS[item.i]}
                  editMode={layout.editMode}
                >
                  {renderWidget(item.i)}
                </WidgetCard>
              </div>
            ))}
          </ResponsiveGridLayout>
        )}
      </main>

      <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
    </div>
  );
}
