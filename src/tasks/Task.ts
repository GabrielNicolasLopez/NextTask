import { parseDuration } from "../utils/DurationParser";

export type TaskStatus = "pending" | "scheduled" | "completed" | "cancelled" | "blocked";
export type TaskPriority = "low" | "normal" | "high" | "critical";
export type TaskEnergy = "low" | "medium" | "high";
export type ScheduleSource = "manual" | "assistant";

export interface Task {
  id: string;
  title: string;
  duration: number;
  status: TaskStatus;
  priority: TaskPriority;
  description: string;
  deadline?: string;
  project?: string;
  category?: string;
  tags: string[];
  energy?: TaskEnergy;
  context?: string;
  dependencies: string[];
  scheduled_start?: string;
  scheduled_end?: string;
  google_calendar_id?: string;
  google_event_id?: string;
  schedule_source?: ScheduleSource;
  schedule_missed: boolean;
  reschedule_count: number;
  created_at: string;
  updated_at: string;
  completed_at?: string;
  source_note?: string;
  source_path?: string;
}

export interface CreateTaskInput {
  title: string;
  duration: number | string;
  priority?: TaskPriority | string;
  description?: string;
  deadline?: string;
  project?: string;
  category?: string;
  tags?: string[];
  energy?: TaskEnergy | string;
  context?: string;
  dependencies?: string[];
  scheduled_start?: string;
  scheduled_end?: string;
  schedule_source?: ScheduleSource;
  source_note?: string;
}

export const TASK_STATUSES: TaskStatus[] = [
  "pending",
  "scheduled",
  "completed",
  "cancelled",
  "blocked"
];

export const TASK_PRIORITIES: TaskPriority[] = [
  "low",
  "normal",
  "high",
  "critical"
];

export const TASK_ENERGIES: TaskEnergy[] = [
  "low",
  "medium",
  "high"
];

export function isOpenTask(task: Task): boolean {
  return task.status !== "completed" && task.status !== "cancelled";
}

export function isScheduled(task: Task): boolean {
  return Boolean(task.scheduled_start && task.scheduled_end);
}

export function normalizeStatus(value: unknown): TaskStatus {
  const raw = String(value ?? "pending").trim().toLowerCase();
  if (raw === "pendiente") return "pending";
  if (raw === "programada" || raw === "programado") return "scheduled";
  if (raw === "completada" || raw === "completado" || raw === "done") return "completed";
  if (raw === "cancelada" || raw === "cancelado") return "cancelled";
  if (raw === "bloqueada" || raw === "bloqueado") return "blocked";
  return TASK_STATUSES.includes(raw as TaskStatus) ? (raw as TaskStatus) : "pending";
}

export function normalizePriority(value: unknown): TaskPriority {
  const raw = String(value ?? "normal").trim().toLowerCase();
  if (raw === "baja" || raw === "low") return "low";
  if (raw === "media" || raw === "normal" || raw === "medium") return "normal";
  if (raw === "alta" || raw === "high") return "high";
  if (raw === "critica" || raw === "critica" || raw === "critical" || raw === "urgent") return "critical";
  return "normal";
}

export function normalizeEnergy(value: unknown): TaskEnergy | undefined {
  const raw = String(value ?? "").trim().toLowerCase();
  if (!raw) return undefined;
  if (raw === "baja" || raw === "low") return "low";
  if (raw === "media" || raw === "medium" || raw === "normal") return "medium";
  if (raw === "alta" || raw === "high") return "high";
  return undefined;
}

export function priorityWeight(priority: TaskPriority): number {
  switch (priority) {
    case "critical":
      return 4;
    case "high":
      return 3;
    case "normal":
      return 2;
    case "low":
      return 1;
  }
}

export function priorityLabel(priority: TaskPriority): string {
  switch (priority) {
    case "critical":
      return "Critica";
    case "high":
      return "Alta";
    case "normal":
      return "Normal";
    case "low":
      return "Baja";
  }
}

export function statusLabel(status: TaskStatus): string {
  switch (status) {
    case "pending":
      return "Pendiente";
    case "scheduled":
      return "Programada";
    case "completed":
      return "Completada";
    case "cancelled":
      return "Cancelada";
    case "blocked":
      return "Bloqueada";
  }
}

export function toArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
      return trimmed
        .slice(1, -1)
        .split(",")
        .map((item) => item.trim().replace(/^["']|["']$/g, ""))
        .filter(Boolean);
    }
    return trimmed.split(",").map((item) => item.trim()).filter(Boolean);
  }

  return [];
}

export function normalizeDuration(value: unknown, fallback: number): number {
  const parsed = parseDuration(value);
  return parsed && parsed > 0 ? parsed : fallback;
}
