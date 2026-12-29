import type { GridItemLayout, MockPersona, PresetId, WidgetId } from "./types";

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
    label: "Customer 360°",
    description: "Search CRM customers, verification status, contact details & notes",
  },
  "contact-history": {
    label: "Contact History",
    description: "Multi-channel 31-day interaction timeline with filters & CSV export",
  },
  "conversation-inspector": {
    label: "Interaction Details",
    description: "Call timeline, participants, recordings & case details",
  },
  "agent-status": {
    label: "My Status & Skills",
    description: "Your presence, routing status, assigned queues & skills",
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
      { i: "conversation-inspector", x: 4, y: 8, w: 8, h: 10, minW: 4, minH: 8 },
      { i: "queue-health", x: 4, y: 18, w: 8, h: 6, minW: 4, minH: 5 },
    ],
  },
  supervisor: {
    label: "Supervisor",
    layouts: [
      { i: "queue-health", x: 0, y: 0, w: 8, h: 7, minW: 4, minH: 5 },
      { i: "agent-status", x: 8, y: 0, w: 4, h: 7, minW: 3, minH: 5 },
      { i: "contact-history", x: 0, y: 7, w: 8, h: 8, minW: 5, minH: 6 },
      { i: "customer-profile", x: 8, y: 7, w: 4, h: 17, minW: 3, minH: 10 },
      { i: "conversation-inspector", x: 0, y: 15, w: 8, h: 9, minW: 4, minH: 7 },
    ],
  },
  compact: {
    label: "Compact",
    layouts: [
      { i: "customer-profile", x: 0, y: 0, w: 4, h: 12, minW: 3, minH: 8 },
      { i: "contact-history", x: 4, y: 0, w: 8, h: 12, minW: 5, minH: 6 },
      { i: "conversation-inspector", x: 0, y: 12, w: 6, h: 9, minW: 4, minH: 6 },
      { i: "queue-health", x: 6, y: 12, w: 6, h: 5, minW: 4, minH: 4 },
      { i: "agent-status", x: 6, y: 17, w: 6, h: 4, minW: 4, minH: 4 },
    ],
  },
};

export const ALL_WIDGET_IDS = Object.keys(WIDGET_CATALOG) as WidgetId[];
export const LAYOUT_STORAGE_KEY = "genesys-dashboard-layout-v2";
export const PERSONA_STORAGE_KEY = "genesys-dashboard-persona-v1";
