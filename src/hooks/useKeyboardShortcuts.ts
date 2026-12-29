import { useEffect } from "react";

interface Options {
  enabled: boolean;
  onToggleEditMode: () => void;
  onStepHistory: (direction: 1 | -1) => void;
  onToggleShortcuts: () => void;
  onEscape: () => void;
}

export function useKeyboardShortcuts({
  enabled,
  onToggleEditMode,
  onStepHistory,
  onToggleShortcuts,
  onEscape,
}: Options) {
  useEffect(() => {
    if (!enabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onEscape();
        return;
      }
      const target = e.target as HTMLElement | null;
      const typing =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);
      if (typing) return;

      if (e.key === "/") {
        e.preventDefault();
        document.getElementById("contact-search")?.focus();
      } else if (e.key === "e" || e.key === "E") {
        onToggleEditMode();
      } else if (e.key === "?") {
        e.preventDefault();
        onToggleShortcuts();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        onStepHistory(1);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        onStepHistory(-1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [enabled, onToggleEditMode, onStepHistory, onToggleShortcuts, onEscape]);
}
