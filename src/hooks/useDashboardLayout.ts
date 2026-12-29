import { useCallback, useEffect, useMemo, useState } from "react";
import type { Layout } from "react-grid-layout";
import { ALL_WIDGET_IDS, LAYOUT_PRESETS, LAYOUT_STORAGE_KEY } from "../layouts";
import type { GridItemLayout, PresetId, WidgetId } from "../types";

export interface StoredLayoutState {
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
        if (layouts.length > 0 && visible.length > 0 && parsed.preset in LAYOUT_PRESETS) {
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

  const handleLayoutChange = useCallback(
    (nextLayout: Layout) => {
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
    },
    [editMode]
  );

  const visibleLayoutItems = useMemo(
    () => layoutState.layouts.filter((item) => layoutState.visible.includes(item.i)),
    [layoutState]
  );

  return {
    layoutState,
    visibleLayoutItems,
    editMode,
    setEditMode,
    toggleEditMode,
    showWidgetPicker,
    setShowWidgetPicker,
    applyPreset,
    toggleWidget,
    handleLayoutChange,
  };
}
