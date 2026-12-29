import {
  Headset,
  Keyboard,
  LogOut,
  Moon,
  PhoneIncoming,
  RefreshCw,
  SlidersHorizontal,
  Sun,
} from "lucide-react";
import type { ThemeMode } from "../../hooks/useTheme";
import { ALL_WIDGET_IDS } from "../../layouts";
import type { MockPersona } from "../../types";
import { initials } from "../../utils/format";

interface TopbarProps {
  orgName: string;
  persona: MockPersona;
  theme: ThemeMode;
  editMode: boolean;
  showWidgetPicker: boolean;
  visibleCount: number;
  refreshing: boolean;
  callActive: boolean;
  onToggleCall: () => void;
  onToggleEditMode: () => void;
  onToggleWidgetPicker: () => void;
  onToggleShortcuts: () => void;
  onToggleTheme: () => void;
  onRefresh: () => void;
  onLogout: () => void;
}

export function Topbar({
  orgName,
  persona,
  theme,
  editMode,
  showWidgetPicker,
  visibleCount,
  refreshing,
  callActive,
  onToggleCall,
  onToggleEditMode,
  onToggleWidgetPicker,
  onToggleShortcuts,
  onToggleTheme,
  onRefresh,
  onLogout,
}: TopbarProps) {
  return (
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
          {orgName}
        </span>
      </div>

      <div className="topbar-right">
        <button
          type="button"
          className={`btn btn-sm${callActive ? " btn-primary" : ""}`}
          onClick={onToggleCall}
        >
          <PhoneIncoming size={13} />
          {callActive ? "End Call" : "Simulate Call"}
        </button>

        <button
          type="button"
          className={`btn btn-sm${editMode ? " btn-primary" : ""}`}
          onClick={onToggleEditMode}
        >
          <SlidersHorizontal size={13} />
          {editMode ? "Done Editing" : "Customize Layout"}
        </button>

        <button
          type="button"
          className="btn btn-sm"
          onClick={onToggleWidgetPicker}
          aria-expanded={showWidgetPicker}
        >
          Widgets ({visibleCount}/{ALL_WIDGET_IDS.length})
        </button>

        <button
          type="button"
          className="btn btn-sm btn-ghost"
          onClick={onToggleShortcuts}
          title="Keyboard shortcuts (?)"
          aria-label="Keyboard shortcuts"
        >
          <Keyboard size={14} />
        </button>

        <button
          type="button"
          className="btn btn-sm btn-ghost"
          onClick={onToggleTheme}
          title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
          aria-label="Toggle color theme"
        >
          {theme === "light" ? <Moon size={14} /> : <Sun size={14} />}
        </button>

        <button
          type="button"
          className="btn btn-sm btn-ghost"
          onClick={onRefresh}
          disabled={refreshing}
          title="Refresh workspace"
          aria-label="Refresh workspace"
        >
          <RefreshCw size={13} className={refreshing ? "spin" : undefined} />
        </button>

        <span className="persona-chip">
          <span className="avatar accent sm">{initials(persona.name)}</span>
          <span>{persona.name}</span>
        </span>

        <button
          type="button"
          className="btn btn-sm btn-ghost"
          onClick={onLogout}
          title="Sign out"
          aria-label="Sign out"
        >
          <LogOut size={13} />
        </button>
      </div>
    </header>
  );
}
