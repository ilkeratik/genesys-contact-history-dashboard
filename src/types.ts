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
  | "queue-health";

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

export interface CrmCustomer {
  crmId: string;
  firstName: string;
  lastName: string;
  title?: string;
  organization?: string;
  email?: string;
  phone?: string;
  tier?: string;
  region?: string;
  accountCode?: string;
  preferredChannel?: string;
  verificationStatus?: string;
  verificationMethod?: string;
  updatedAt?: string;
}

export interface CrmNote {
  id: string;
  crmId: string;
  text: string;
  author?: string;
  createdAt?: string;
}

export interface CustomerProfileResponse {
  customer: CrmCustomer;
  notes: CrmNote[];
}

export interface EnrichedInteraction {
  conversationId: string;
  externalTag?: string;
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

export interface ContactHistoryResponse {
  crmId: string;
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
  externalTag?: string;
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

export interface PredictedText {
  text?: string;
  confidence?: number;
}

export interface PredictedWrapupCode {
  id?: string;
  name?: string;
  confidence?: number;
}

export interface ConversationSessionSummary {
  id?: string;
  text?: string;
  confidence?: number;
  status?: string;
  mediaType?: string;
  communicationId?: string;
  dateCreated?: string;
  dateModified?: string;
  editedSummary?: { id?: string; text?: string; dateModified?: string };
  predictedReason?: PredictedText;
  predictedResolution?: PredictedText;
  predictedWrapupCodes?: PredictedWrapupCode[];
}

export interface GenesysConversationSummaries {
  sessionSummaries?: ConversationSessionSummary[];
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

export interface GenesysOrganization {
  id: string;
  name?: string;
  domain?: string;
  defaultCountryCode?: string;
  defaultLanguage?: string;
}
