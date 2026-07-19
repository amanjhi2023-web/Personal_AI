export interface FileItem {
  name: string;
  path: string;
  type: "file" | "directory";
  size?: number;
  updatedAt?: string;
  children?: FileItem[];
}

export interface SystemMetrics {
  cpu: {
    model: string;
    cores: number;
    loadAverage: number[];
  };
  memory: {
    total: number;
    free: number;
    used: number;
    percent: number;
  };
  disk: {
    total: string;
    used: string;
    free: string;
    percent: string;
  };
  os: {
    platform: string;
    release: string;
    hostname: string;
    uptime: number;
  };
  timestamp: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: string;
  groundingUrls?: Array<{ uri: string; title: string }>;
  actionsExecuted?: string[];
}

export interface ActionLog {
  id: string;
  timestamp: string;
  type: "INFO" | "COMMAND" | "FILE" | "SYSTEM" | "ALERT" | "SECURITY";
  message: string;
}

export interface VirtualWindow {
  id: string;
  title: string;
  appName: "terminal" | "explorer" | "editor" | "browser" | "spotify" | "monitor" | "notes" | "calendar" | "office" | "help";
  isOpen: boolean;
  isMaximized: boolean;
  isMinimized: boolean;
  position: { x: number; y: number };
  size: { width: number; height: number };
}

export interface OfficeSection {
  heading: string;
  body: string;
}

export interface GeneratedOfficeFile {
  type: "pdf" | "word" | "powerpoint" | "excel";
  fileName: string;
  title: string;
  topic: string;
  sections: OfficeSection[];
}

export interface NoteItem {
  id: string;
  title: string;
  content: string;
  updatedAt: string;
}

export interface TaskItem {
  id: string;
  text: string;
  completed: boolean;
  dueDate?: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  time: string;
  description?: string;
}
