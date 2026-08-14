import { TaskPriority, TaskEnergy } from "../tasks/Task";

export type DefaultSort =
  | "duration_asc"
  | "duration_desc"
  | "priority"
  | "deadline"
  | "created"
  | "scheduled"
  | "project"
  | "status";

export type MissedTaskMode = "nothing" | "ask" | "auto";

export interface PlanningWindow {
  enabled: boolean;
  start: string;
  end: string;
}

export interface TaskAssistantSettings {
  openOnStartup: boolean;
  showCompleted: boolean;
  taskFolder: string;
  defaultDuration: number;
  defaultPriority: TaskPriority;
  defaultSort: DefaultSort;
  planningWindows: Record<string, PlanningWindow>;
  bufferMinutes: number;
  maxDailyMinutes: number;
  defaultContext: string;
  defaultEnergy?: TaskEnergy;
  avoidWeekends: boolean;
  allowNightPlanning: boolean;
  allowSplitTasks: boolean;
  missedTaskMode: MissedTaskMode;
  rescheduleAssistantCreated: boolean;
  rescheduleManual: boolean;
  keepOriginalDeadline: boolean;
  boostAfterReschedules: boolean;
  warnDeadlineRisk: boolean;
  googleConnected: boolean;
  googleAccount: string;
  targetCalendarId: string;
  blockingCalendarIds: string[];
  syncOnStartup: boolean;
  syncOnFocus: boolean;
  syncIntervalMinutes: number;
}

export const DEFAULT_SETTINGS: TaskAssistantSettings = {
  openOnStartup: true,
  showCompleted: false,
  taskFolder: "Task Assistant/Tasks",
  defaultDuration: 30,
  defaultPriority: "normal",
  defaultSort: "duration_asc",
  planningWindows: {
    "0": { enabled: false, start: "08:00", end: "23:00" },
    "1": { enabled: true, start: "08:00", end: "23:00" },
    "2": { enabled: true, start: "08:00", end: "23:00" },
    "3": { enabled: true, start: "08:00", end: "23:00" },
    "4": { enabled: true, start: "08:00", end: "23:00" },
    "5": { enabled: true, start: "08:00", end: "22:00" },
    "6": { enabled: false, start: "08:00", end: "23:00" }
  },
  bufferMinutes: 10,
  maxDailyMinutes: 480,
  defaultContext: "",
  defaultEnergy: undefined,
  avoidWeekends: true,
  allowNightPlanning: false,
  allowSplitTasks: false,
  missedTaskMode: "ask",
  rescheduleAssistantCreated: true,
  rescheduleManual: false,
  keepOriginalDeadline: true,
  boostAfterReschedules: true,
  warnDeadlineRisk: true,
  googleConnected: false,
  googleAccount: "",
  targetCalendarId: "",
  blockingCalendarIds: [],
  syncOnStartup: false,
  syncOnFocus: true,
  syncIntervalMinutes: 5
};

export const DAY_LABELS: Record<string, string> = {
  "0": "Domingo",
  "1": "Lunes",
  "2": "Martes",
  "3": "Miercoles",
  "4": "Jueves",
  "5": "Viernes",
  "6": "Sabado"
};

export function normalizeSettings(raw: Partial<TaskAssistantSettings> | null | undefined): TaskAssistantSettings {
  const defaults = cloneDefaultSettings();
  const loaded = raw ?? {};
  return {
    ...defaults,
    ...loaded,
    planningWindows: {
      ...defaults.planningWindows,
      ...(loaded.planningWindows ?? {})
    },
    blockingCalendarIds: loaded.blockingCalendarIds ?? defaults.blockingCalendarIds
  };
}

export function cloneDefaultSettings(): TaskAssistantSettings {
  return JSON.parse(JSON.stringify(DEFAULT_SETTINGS)) as TaskAssistantSettings;
}
