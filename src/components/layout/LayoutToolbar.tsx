import { LayoutGrid, RotateCcw } from "lucide-react";
import { ALL_WIDGET_IDS, LAYOUT_PRESETS, WIDGET_CATALOG } from "../../layouts";
import type { PresetId, WidgetId } from "../../types";

interface LayoutToolbarProps {
  editMode: boolean;
  showWidgetPicker: boolean;
  activePreset: PresetId;
  defaultPreset: PresetId;
  visibleWidgets: WidgetId[];
  onApplyPreset: (preset: PresetId) => void;
  onToggleWidget: (id: WidgetId) => void;
  onClosePicker: () => void;
}

export function LayoutToolbar({
  editMode,
  showWidgetPicker,
  activePreset,
  defaultPreset,
  visibleWidgets,
  onApplyPreset,
  onToggleWidget,
  onClosePicker,
}: LayoutToolbarProps) {
  return (
    <>
      {editMode && (
        <div className="edit-banner">
          <span className="edit-banner-label">
            <LayoutGrid size={14} />
            Drag widgets by their grip handle or resize from the bottom-right corner. Your layout is saved automatically.
          </span>
          <div className="preset-group">
            {(Object.keys(LAYOUT_PRESETS) as PresetId[]).map((pid) => (
              <button
                key={pid}
                type="button"
                className={`btn btn-sm${activePreset === pid ? " btn-primary" : ""}`}
                onClick={() => onApplyPreset(pid)}
              >
                {LAYOUT_PRESETS[pid].label}
              </button>
            ))}
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => onApplyPreset(defaultPreset)}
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
            <button type="button" className="btn btn-sm" onClick={onClosePicker}>
              Close
            </button>
          </div>
          <div className="widget-picker-grid">
            {ALL_WIDGET_IDS.map((id) => {
              const checked = visibleWidgets.includes(id);
              return (
                <label key={id} className={`picker-item${checked ? " active" : ""}`}>
                  <input type="checkbox" checked={checked} onChange={() => onToggleWidget(id)} />
                  <span>
                    <strong className="picker-item-title">{WIDGET_CATALOG[id].label}</strong>
                    <span className="picker-item-desc">{WIDGET_CATALOG[id].description}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </section>
      )}
    </>
  );
}
