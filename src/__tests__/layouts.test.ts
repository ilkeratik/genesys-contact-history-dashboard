import { describe, expect, it } from "vitest";
import { ALL_WIDGET_IDS, LAYOUT_PRESETS } from "../layouts";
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
});
