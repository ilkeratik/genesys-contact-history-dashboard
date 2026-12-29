import { useCallback, useEffect, useMemo, useState } from "react";
import type { Layout } from "react-grid-layout";
import {
  ALL_WIDGET_IDS,
  buildResponsiveLayouts,
  LAYOUT_PRESETS,
  LAYOUT_STORAGE_KEY,
  type GridBreakpoint,
} from "../layouts";
import type { GridItemLayout, PresetId, WidgetId } from "../types";

export interface StoredLayoutState {
  layouts: GridItemLayout[];
  visible: WidgetId[];
  preset: PresetId;
}

function isValidItem(item: GridItemLayout): boolean {
  return (
    Number.isFinite(item.x) &&
    Number.isFinite(item.y) &&
    Number.isFinite(item.w) &&
    Number.isFinite(item.h) &&
    item.x >= 0 &&
    item.y >= 0 &&
    item.w >= 2 &&
    item.w <= 12 &&
    item.h >= 3 &&
    item.x + item.w <= 12
  );
}

function loadStoredLayout(fallbackPreset: PresetId): StoredLayoutState {
  try {
    const raw = localStorage.getItem(LAYOUT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StoredLayoutState;
      if (Array.isArray(parsed.layouts) && Array.isArray(parsed.visible)) {
        const validSet = new Set<string>(ALL_WIDGET_IDS);
        const layouts = parsed.layouts.filter((item) => validSet.has(item.i) && isValidItem(item));
        const visible = parsed.visible.filter((id) => validSet.has(id));
        if (layouts.length === ALL_WIDGET_IDS.length && visible.length > 0 && parsed.preset in LAYOUT_PRESETS) {
          return { layouts, visible, preset: parsed.preset };
        }
      }
    }
  } catch {
    // ignore storage errors
  }
  return {
    layouts: LAYOUT_PRESETS[fallbackPreset].layouts.map((item) => ({ ...item })),
    visible: [...ALL_WIDGET_IDS],
    preset: fallbackPreset,
  };
}

export function useDashboardLayout(defaultPreset: PresetId) {
  const [editMode, setEditMode] = useState(false);
  const [showWidgetPicker, setShowWidgetPicker] = useState(false);
  const [activeBreakpoint, setActiveBreakpoint] = useState<GridBreakpoint>("lg");
  const [layoutState, setLayoutState] = useState<StoredLayoutState>(() =>
    loadStoredLayout(defaultPreset)
  );

  useEffect(() => {
    try {
      localStorage.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(layoutState));
    } catch {
      // ignore storage errors
    }
  }, [layoutState]);

  const applyPreset = useCallback((preset: PresetId) => {
    setLayoutState({
      layouts: LAYOUT_PRESETS[preset].layouts.map((item) => ({ ...item })),
      visible: [...ALL_WIDGET_IDS],
      preset,
    });
  }, []);

  const toggleWidget = useCallback((id: WidgetId) => {
    setLayoutState((prev) => {
      const exists = prev.visible.includes(id);
      if (exists && prev.visible.length === 1) return prev;
      return {
        ...prev,
        visible: exists ? prev.visible.filter((w) => w !== id) : [...prev.visible, id],
      };
    });
  }, []);

  const toggleEditMode = useCallback(() => {
    setEditMode((prev) => {
      const next = !prev;
      if (!next) setShowWidgetPicker(false);
      return next;
    });
  }, []);

  const handleBreakpointChange = useCallback((nextBreakpoint: string) => {
    if (nextBreakpoint === "lg" || nextBreakpoint === "md" || nextBreakpoint === "sm") {
      setActiveBreakpoint(nextBreakpoint);
    }
  }, []);

  const handleLayoutChange = useCallback(
    (nextLayout: Layout) => {
      // Only persist user drag/resize edits on the desktop 12-col grid so mobile/tablet reflows never overwrite desktop positions
      if (!editMode || activeBreakpoint !== "lg") return;
      setLayoutState((prev) => {
        const byId = new Map<string, GridItemLayout>();
        prev.layouts.forEach((l) => byId.set(l.i, l));
        nextLayout.forEach((item) => {
          const prevItem = byId.get(item.i);
          if (prevItem && Number.isFinite(item.x) && Number.isFinite(item.w) && item.x + item.w <= 12) {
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
    },
    [editMode, activeBreakpoint]
  );

  const visibleLayoutItems = useMemo(
    () => layoutState.layouts.filter((item) => layoutState.visible.includes(item.i)),
    [layoutState]
  );

  const responsiveLayouts = useMemo(
    () => buildResponsiveLayouts(visibleLayoutItems),
    [visibleLayoutItems]
  );

  return {
    layoutState,
    visibleLayoutItems,
    responsiveLayouts,
    editMode,
    setEditMode,
    toggleEditMode,
    showWidgetPicker,
    setShowWidgetPicker,
    applyPreset,
    toggleWidget,
    handleBreakpointChange,
    handleLayoutChange,
  };
}
