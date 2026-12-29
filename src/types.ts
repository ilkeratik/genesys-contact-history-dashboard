export interface MockPersona {
  userId: string;
  name: string;
  role: "Agent" | "Supervisor";
  title: string;
  department: string;
  email: string;
  defaultPreset: PresetId;
}

export type WidgetId =
  | "customer-profile"
  | "contact-history"
  | "conversation-inspector"
  | "agent-status"
  | "queue-health"
  | "cache-telemetry";

export type PresetId = "agent-focus" | "supervisor" | "compact";

export interface GridItemLayout {
  i: WidgetId;
  x: number;
  y: number;
  w: number;
  h: number;
  minW?: number;
  minH?: number;
}

export interface GenesysPage<T> {
  entities: T[];
  pageSize: number;
  pageNumber: number;
  total?: number;
  pageCount?: number;
}

export interface PhoneNumber {
  display?: string;
  e164?: string;
}

export interface GenesysExternalContact {
  id: string;
  firstName?: string;
  lastName?: string;
  middleName?: string;
  title?: string;
  workEmail?: string;
  personalEmail?: string;
  workPhone?: PhoneNumber;
  cellPhone?: PhoneNumber;
  externalOrganization?: { id?: string; name?: string };
  modifyDate?: string;
  createDate?: string;
  customFields?: Record<string, unknown>;
}

export interface GenesysContactNote {
  id: string;
  entityId?: string;
  noteText?: string;
  createDate?: string;
  modifyDate?: string;
  createdBy?: { id?: string; name?: string };
}

export interface ContactProfileResponse {
  contact: GenesysExternalContact;
  notes: GenesysContactNote[];
}

export interface EnrichedInteraction {
  conversationId: string;
  startTime?: string;
  endTime?: string;
  mediaType: string;
  direction?: string;
  ani?: string;
  dnis?: string;
  queueId?: string;
  queueName?: string;
  agentId?: string;
  agentName?: string;
  wrapUpCode?: string;
  wrapUpName?: string;
  wrapUpNote?: string;
  disconnectType?: string;
  handleTimeMs?: number;
  talkTimeMs?: number;
  acwTimeMs?: number;
  waitTimeMs?: number;
  ivrTimeMs?: number;
  heldTimeMs?: number;
}

export interface ApiTraceEntry {
  id: number;
  kind: "api" | "audit";
  method: string;
  path: string;
  status: number | string;
  elapsedMs: number;
  correlationId: string | null;
  timestamp: string;
}

export interface ContactHistoryResponse {
  contactId: string;
  interval: string;
  windowDays: number;
  totalInteractions: number;
  avgHandleTimeMs?: number;
  lastInteractionAt?: string;
  channelBreakdown: Record<string, number>;
  interactions: EnrichedInteraction[];
}

export interface ConversationParticipant {
  id: string;
  name?: string;
  purpose?: string;
  queueId?: string;
  userId?: string;
  attributes?: Record<string, string>;
}

export interface GenesysConversation {
  id: string;
  startTime?: string;
  endTime?: string;
  address?: string;
  participants: ConversationParticipant[];
}

export interface GenesysRecording {
  id: string;
  conversationId?: string;
  name?: string;
  startTime?: string;
  endTime?: string;
  media?: string;
  mediaSubtype?: string;
  fileState?: string;
  annotations?: { id?: string; name?: string; type?: string; description?: string }[];
}

export interface GenesysUser {
  id: string;
  name?: string;
  email?: string;
  department?: string;
  title?: string;
  state?: string;
}

export interface GenesysUserPresence {
  source?: string;
  primary?: boolean;
  presenceDefinition?: { id?: string; systemPresence?: string };
  message?: string;
  modifiedDate?: string;
}

export interface GenesysRoutingStatus {
  userId?: string;
  status?: string;
  startTime?: string;
}

export interface GenesysQueue {
  id: string;
  name: string;
  description?: string;
  memberCount?: number;
}

export interface GenesysRoutingSkill {
  id: string;
  name: string;
  proficiency?: number;
  state?: string;
}

export interface GenesysEstimatedWaitTime {
  estimatedWaitTimeSeconds?: number;
  mediaType?: string;
}

export interface QueueObservationResult {
  group?: { queueId?: string };
  data?: { metric?: string; stats?: { count?: number } }[];
}

export interface QueueObservationResponse {
  results?: QueueObservationResult[];
}

export interface GenesysCacheStats {
  name: string;
  estimatedSize: number;
  hitCount: number;
  missCount: number;
  hitRate: number;
  evictionCount: number;
}

export interface GenesysOrganization {
  id: string;
  name?: string;
  domain?: string;
  defaultCountryCode?: string;
  defaultLanguage?: string;
}
