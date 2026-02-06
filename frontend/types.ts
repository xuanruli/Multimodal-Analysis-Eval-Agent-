export enum Sender {
  USER = 'user',
  AGENT = 'agent'
}

export interface Attachment {
  name: string;
  path: string;
  type: string;
  size: number;
  previewUrl?: string;
}

export interface Message {
  id: string;
  text: string;
  sender: Sender;
  timestamp: Date;
  isThinking?: boolean;
  renderings?: Rendering[];
  attachments?: Attachment[];
  reasoningText?: string;
}

export interface BackendFile {
  id: string;
  name: string;
  type: string;
  size?: number;
  mtime?: number;
  url?: string;
  category: 'docs' | 'images' | 'videos' | 'other';
}

export interface SandboxConnectResponse {
  url: string;
  token: string;
}

// Table cell types
export interface TableCell {
  type: 'text' | 'image' | 'images' | 'video' | 'videos';
  content?: string;    // for text
  path?: string;       // for image/video
  paths?: string[];    // for images/videos
  label?: string;      // optional label
}

// Atomic rendering types
export interface TextRendering {
  type: 'text';
  content: string;
}

export interface ImageRendering {
  type: 'image';
  path: string;
  label?: string;
  caption?: string;
}

export interface TableRendering {
  type: 'table';
  headers?: string[];
  rows: TableCell[][];
}

export interface SectionRendering {
  type: 'section';
  title: string;
  children: Rendering[];
}

export interface VideoRendering {
  type: 'video';
  path: string;
  caption?: string;
}

export interface AudioRendering {
  type: 'audio';
  path: string;
  caption?: string;
}

export interface MermaidRendering {
  type: 'mermaid';
  content: string;
  title?: string;
}

export interface ChartDataPoint {
  name: string;
  value: number;
  series?: Record<string, number>;
}

export interface ChartRendering {
  type: 'chart';
  chartType: 'bar' | 'line';
  data: ChartDataPoint[];
  title?: string;
  xLabel?: string;
  yLabel?: string;
}

export interface RowRendering {
  type: 'row';
  id?: string;
  children: Rendering[];
  align?: 'start' | 'center' | 'end' | 'stretch' | 'space-between';
  gap?: number;
}

export interface ColumnRendering {
  type: 'column';
  id?: string;
  children: Rendering[];
  align?: 'start' | 'center' | 'end' | 'stretch';
  gap?: number;
}

export interface CardRendering {
  type: 'card';
  id?: string;
  children: Rendering[];  
  title?: string;
}

export interface TabItem {
  title: string;
  content: Rendering;
}

export interface TabsRendering {
  type: 'tabs';
  id?: string;
  items: TabItem[];
}

export interface DividerRendering {
  type: 'divider';
  id?: string;
  axis?: 'horizontal' | 'vertical';
}

export interface ModalRendering {
  type: 'modal';
  id?: string;
  trigger: Rendering;
  children: Rendering[];  
}

export interface IconRendering {
  type: 'icon';
  id?: string;
  iconName: string;
  size?: number;
}

export interface ButtonRendering {
  type: 'button';
  id?: string;
  label: string;
  action: string;
  context?: Record<string, unknown>;
  primary?: boolean;
}

export interface CheckboxRendering {
  type: 'checkbox';
  id?: string;
  label: string;
  checked?: boolean;
  onChange?: string;
}

export interface ChoiceRendering {
  type: 'choice';
  id?: string;
  label: string;
  options: string[];
  value?: string[];
  multi?: boolean;
  onChange?: string;
}

// Union of all rendering types
export type Rendering =
  | TextRendering
  | ImageRendering
  | TableRendering
  | SectionRendering
  | VideoRendering
  | AudioRendering
  | MermaidRendering
  | ChartRendering
  | RowRendering
  | ColumnRendering
  | CardRendering
  | TabsRendering
  | DividerRendering
  | ModalRendering
  | IconRendering
  | ButtonRendering
  | CheckboxRendering
  | ChoiceRendering;

export interface Report {
  id: string;
  title: string;
  content?: string;  // For backward compatibility (markdown)
  renderings?: Rendering[];  // For structured reports
  generatedAt: Date;
  tags: string[];
  threadId?: string;  // For exporting sandbox files
}

export enum View {
  CHAT = 'chat',
  FILES = 'files',
  REPORTS = 'reports'
}

export interface FilesResponse {
  docs: string[];
  images: string[];
  videos: string[];
  error?: string;
}

export interface HealthResponse {
  status: string;
  service?: string;
  error?: string;
}

export interface StreamTokenEvent {
  type: 'token';
  content: string;
  tool_calls?: { name: string; args: string }[] | null;
}

export interface StreamUpdateEvent {
  type: 'update';
  node: string;
  data: {
    messages?: { type: string; content: string }[];
    [key: string]: unknown;
  };
}

export interface StreamErrorEvent {
  type: 'error';
  message: string;
}

export interface StreamReportDslOutputEvent {
  type: 'report_dsl_output';
  content?: string;  // Markdown content (backward compatible)
  renderings?: Rendering[];  // Structured renderings (new format)
}

export interface StreamReasoningEvent {
  type: 'reasoning';
  content: string;
}

export interface StreamPhaseEvent {
  type: 'phase';
  name: string;  // e.g., "analyze_multimodal", "execute_code"
  status: 'started' | 'completed' | 'error';
}

export interface StreamFilesUpdatedEvent {
  type: 'files_updated';
  content: string;
}

export type StreamEvent =
  | StreamTokenEvent
  | StreamUpdateEvent
  | StreamErrorEvent
  | StreamReportDslOutputEvent
  | StreamReasoningEvent
  | StreamPhaseEvent
  | StreamFilesUpdatedEvent;
