import { describe, expect, it } from "vitest";
import {
  ALL_WIDGET_IDS,
  buildResponsiveLayouts,
  GRID_BREAKPOINTS,
  GRID_COLS,
  LAYOUT_PRESETS,
} from "../layouts";
import type { PresetId } from "../types";

describe("dashboard layout presets", () => {
  it("defines all 5 widgets with valid grid coordinates in every preset", () => {
    const presetIds = Object.keys(LAYOUT_PRESETS) as PresetId[];
    expect(presetIds).toEqual(["agent-focus", "supervisor", "compact"]);

    for (const id of presetIds) {
      const items = LAYOUT_PRESETS[id].layouts;
      expect(items.map((i) => i.i).sort()).toEqual([...ALL_WIDGET_IDS].sort());
      for (const item of items) {
        expect(item.x).toBeGreaterThanOrEqual(0);
        expect(item.y).toBeGreaterThanOrEqual(0);
        expect(item.w).toBeGreaterThan(0);
        expect(item.h).toBeGreaterThan(0);
        expect(item.x + item.w).toBeLessThanOrEqual(12);
      }
    }
  });

  it("includes a 0-width breakpoint floor and clamps responsive layouts cleanly across lg/md/sm", () => {
    expect(GRID_BREAKPOINTS.sm).toBe(0);

    for (const preset of Object.values(LAYOUT_PRESETS)) {
      const responsive = buildResponsiveLayouts(preset.layouts);
      for (const bp of ["lg", "md", "sm"] as const) {
        const cols = GRID_COLS[bp];
        expect(responsive[bp]).toHaveLength(ALL_WIDGET_IDS.length);
        for (const item of responsive[bp]) {
          expect(item.x).toBeGreaterThanOrEqual(0);
          expect(item.w).toBeGreaterThan(0);
          expect(item.x + item.w).toBeLessThanOrEqual(cols);
          if (item.minW != null) {
            expect(item.minW).toBeLessThanOrEqual(cols);
          }
        }
      }
    }
  });
});
