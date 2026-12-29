import type { GridItemLayout, MockPersona, PresetId, WidgetId } from "./types";

export const MOBILE_BREAKPOINT = 768;

export const GRID_BREAKPOINTS = { lg: 1200, md: 900, sm: 0 } as const;
export const GRID_COLS = { lg: 12, md: 10, sm: 6 } as const;
export type GridBreakpoint = keyof typeof GRID_COLS;

export const MOCK_PERSONAS: MockPersona[] = [
  {
    userId: "u-1001",
    name: "Sofia Martins",
    role: "Agent",
    title: "Senior Specialist",
    department: "Customer Support",
    email: "sofia.martins@example.com",
    defaultPreset: "agent-focus",
  },
  {
    userId: "u-1002",
    name: "Ilker Atik",
    role: "Supervisor",
    title: "Contact Center Supervisor",
    department: "Contact Center Ops",
    email: "ilker.atik@example.com",
    defaultPreset: "supervisor",
  },
];

export const WIDGET_CATALOG: Record<WidgetId, { label: string; description: string }> = {
  "customer-profile": {
    label: "Customer Profile",
    description: "Search CRM customers, contact details & notes",
  },
  "contact-history": {
    label: "Contact History",
    description: "31-day multi-channel interaction timeline with filters & CSV export",
  },
  "conversation-inspector": {
    label: "Interaction & Copilot Summary",
    description: "Agent Copilot summary, timeline, participants, recordings & attributes",
  },
  "agent-status": {
    label: "My Status & Skills",
    description: "Live presence, routing status, assigned queues & skills",
  },
  "queue-health": {
    label: "Queue Overview",
    description: "Waiting customers, active agents & estimated wait time",
  },
};

export const LAYOUT_PRESETS: Record<PresetId, { label: string; layouts: GridItemLayout[] }> = {
  "agent-focus": {
    label: "Agent Focus",
    layouts: [
      { i: "customer-profile", x: 0, y: 0, w: 4, h: 17, minW: 3, minH: 10 },
      { i: "agent-status", x: 0, y: 17, w: 4, h: 7, minW: 3, minH: 5 },
      { i: "contact-history", x: 4, y: 0, w: 8, h: 8, minW: 5, minH: 6 },
      { i: "conversation-inspector", x: 4, y: 8, w: 8, h: 11, minW: 4, minH: 8 },
      { i: "queue-health", x: 4, y: 19, w: 8, h: 6, minW: 4, minH: 5 },
    ],
  },
  supervisor: {
    label: "Supervisor",
    layouts: [
      { i: "queue-health", x: 0, y: 0, w: 8, h: 7, minW: 4, minH: 5 },
      { i: "agent-status", x: 8, y: 0, w: 4, h: 7, minW: 3, minH: 5 },
      { i: "contact-history", x: 0, y: 7, w: 8, h: 8, minW: 5, minH: 6 },
      { i: "customer-profile", x: 8, y: 7, w: 4, h: 17, minW: 3, minH: 10 },
      { i: "conversation-inspector", x: 0, y: 15, w: 8, h: 10, minW: 4, minH: 7 },
    ],
  },
  compact: {
    label: "Compact",
    layouts: [
      { i: "customer-profile", x: 0, y: 0, w: 4, h: 12, minW: 3, minH: 8 },
      { i: "contact-history", x: 4, y: 0, w: 8, h: 12, minW: 5, minH: 6 },
      { i: "conversation-inspector", x: 0, y: 12, w: 6, h: 10, minW: 4, minH: 6 },
      { i: "queue-health", x: 6, y: 12, w: 6, h: 5, minW: 4, minH: 4 },
      { i: "agent-status", x: 6, y: 17, w: 6, h: 5, minW: 4, minH: 4 },
    ],
  },
};

function scaleLayoutForCols(items: GridItemLayout[], cols: number): GridItemLayout[] {
  if (cols >= 12) {
    return items.map((item) => ({ ...item }));
  }
  if (cols <= 6) {
    let cursorY = 0;
    return [...items]
      .sort((a, b) => a.y - b.y || a.x - b.x)
      .map((item) => {
        const next: GridItemLayout = {
          ...item,
          x: 0,
          y: cursorY,
          w: cols,
          minW: Math.min(item.minW ?? 3, cols),
        };
        cursorY += item.h;
        return next;
      });
  }
  return items.map((item) => {
    const ratio = cols / 12;
    const minW = Math.min(item.minW ?? 3, cols);
    const w = Math.max(minW, Math.min(cols, Math.round(item.w * ratio)));
    const x = Math.max(0, Math.min(cols - w, Math.round(item.x * ratio)));
    return { ...item, x, w, minW };
  });
}

export function buildResponsiveLayouts(
  items: GridItemLayout[]
): Record<GridBreakpoint, GridItemLayout[]> {
  return {
    lg: scaleLayoutForCols(items, GRID_COLS.lg),
    md: scaleLayoutForCols(items, GRID_COLS.md),
    sm: scaleLayoutForCols(items, GRID_COLS.sm),
  };
}

export const ALL_WIDGET_IDS = Object.keys(WIDGET_CATALOG) as WidgetId[];
export const LAYOUT_STORAGE_KEY = "genesys-dashboard-layout-v3";
export const PERSONA_STORAGE_KEY = "genesys-dashboard-persona-v1";
