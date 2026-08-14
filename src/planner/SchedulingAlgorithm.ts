import { Task, priorityWeight } from "../tasks/Task";
import { TaskAssistantSettings } from "../settings/Settings";
import { addMinutes, minutesBetween, parseDate, toLocalIso } from "../utils/DateUtils";
import { TimeWindow } from "./AvailabilityCalculator";

export interface ScheduledTaskProposal {
  task: Task;
  start: Date;
  end: Date;
}

export interface UnscheduledTask {
  task: Task;
  reason: string;
}

export interface PlanningProposal {
  scheduled: ScheduledTaskProposal[];
  unscheduled: UnscheduledTask[];
  freeMinutes: number;
}

export class SchedulingAlgorithm {
  static buildProposal(
    tasks: Task[],
    freeWindows: TimeWindow[],
    settings: TaskAssistantSettings
  ): PlanningProposal {
    const scheduled: ScheduledTaskProposal[] = [];
    const unscheduled: UnscheduledTask[] = [];
    const windows = freeWindows.map((window) => ({ ...window }));
    let usedToday = 0;

    for (const task of sortForPlanning(tasks, settings)) {
      if (settings.maxDailyMinutes > 0 && usedToday + task.duration > settings.maxDailyMinutes) {
        unscheduled.push({ task, reason: "Supera maximo diario configurado." });
        continue;
      }

      const placement = findPlacement(task, windows);
      if (!placement) {
        unscheduled.push({ task, reason: missingReason(task, windows) });
        continue;
      }

      const { index, start, end } = placement;
      scheduled.push({ task, start, end });
      usedToday += task.duration;
      windows[index].start = end;

      if (windows[index].start.getTime() >= windows[index].end.getTime()) {
        windows.splice(index, 1);
      }
    }

    return {
      scheduled,
      unscheduled,
      freeMinutes: freeWindows.reduce((sum, window) => sum + minutesBetween(window.start, window.end), 0)
    };
  }

  static applyProposal(task: Task, proposal: ScheduledTaskProposal): Task {
    return {
      ...task,
      status: "scheduled",
      scheduled_start: toLocalIso(proposal.start),
      scheduled_end: toLocalIso(proposal.end),
      schedule_source: "assistant",
      schedule_missed: false
    };
  }
}

function sortForPlanning(tasks: Task[], settings: TaskAssistantSettings): Task[] {
  return [...tasks].sort((a, b) => scoreTask(b, settings) - scoreTask(a, settings));
}

function scoreTask(task: Task, settings: TaskAssistantSettings): number {
  const priority = priorityWeight(task.priority) * 1000;
  const deadline = parseDate(task.deadline);
  const deadlineScore = deadline
    ? Math.max(0, 1000 - Math.floor((deadline.getTime() - Date.now()) / (60 * 60 * 1000)))
    : 0;
  const reschedule = settings.boostAfterReschedules ? task.reschedule_count * 120 : 0;
  const missed = task.schedule_missed ? 150 : 0;
  const quickWin = Math.max(0, 120 - task.duration);
  return priority + deadlineScore + reschedule + missed + quickWin;
}

function findPlacement(
  task: Task,
  windows: TimeWindow[]
): { index: number; start: Date; end: Date } | null {
  const deadline = parseDate(task.deadline);

  for (let index = 0; index < windows.length; index++) {
    const window = windows[index];
    const start = window.start;
    const end = addMinutes(start, task.duration);

    if (end.getTime() > window.end.getTime()) continue;
    if (deadline && end.getTime() > deadline.getTime()) continue;

    return { index, start, end };
  }

  return null;
}

function missingReason(task: Task, windows: TimeWindow[]): string {
  const biggest = windows.reduce((max, window) => Math.max(max, minutesBetween(window.start, window.end)), 0);
  const deadline = parseDate(task.deadline);
  if (deadline && deadline.getTime() < Date.now()) return "Deadline vencido.";
  if (biggest < task.duration) return `No hay bloque libre de ${task.duration} min.`;
  if (deadline) return "No entra antes del deadline.";
  return "Sin ventana disponible.";
}
