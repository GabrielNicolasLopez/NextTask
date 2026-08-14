import { Notice } from "obsidian";
import { TaskService } from "../tasks/TaskService";
import { Task, isOpenTask, isScheduled } from "../tasks/Task";
import { TaskAssistantSettings } from "../settings/Settings";
import { parseDate, nowIso, endOfDay } from "../utils/DateUtils";
import { Planner } from "./Planner";
import { SchedulingAlgorithm } from "./SchedulingAlgorithm";

export interface RescheduleResult {
  missed: Task[];
  rescheduled: Task[];
}

export class ReschedulingService {
  constructor(
    private readonly taskService: TaskService,
    private readonly planner: Planner,
    private readonly getSettings: () => TaskAssistantSettings
  ) {}

  async markAndMaybeReschedule(): Promise<RescheduleResult> {
    const settings = this.getSettings();
    const now = new Date();
    const all = this.taskService.getAll();
    const missed = all.filter((task) => {
      const end = parseDate(task.scheduled_end);
      if (!isOpenTask(task) || !isScheduled(task) || !end) return false;
      if (end.getTime() >= now.getTime()) return false;
      if (task.schedule_missed) return false;
      if (task.schedule_source === "manual" && !settings.rescheduleManual) return false;
      if (task.schedule_source === "assistant" && !settings.rescheduleAssistantCreated) return false;
      return true;
    });

    const marked: Task[] = [];
    for (const task of missed) {
      marked.push(
        await this.taskService.update({
          ...task,
          status: "pending",
          schedule_missed: true,
          reschedule_count: task.reschedule_count + 1,
          scheduled_start: undefined,
          scheduled_end: undefined,
          google_event_id: undefined,
          google_calendar_id: undefined,
          updated_at: nowIso()
        })
      );
    }

    if (settings.missedTaskMode !== "auto" || marked.length === 0) {
      if (marked.length > 0) new Notice(`${marked.length} tareas incumplidas marcadas.`);
      return { missed: marked, rescheduled: [] };
    }

    await this.taskService.refresh();
    const proposal = this.planner.propose(this.taskService.getAll(), now, endOfDay(now));
    const rescheduled: Task[] = [];

    for (const item of proposal.scheduled) {
      if (!marked.some((task) => task.id === item.task.id)) continue;
      rescheduled.push(
        await this.taskService.update(SchedulingAlgorithm.applyProposal(item.task, item))
      );
    }

    if (rescheduled.length > 0) new Notice(`${rescheduled.length} tareas reprogramadas.`);
    return { missed: marked, rescheduled };
  }
}
