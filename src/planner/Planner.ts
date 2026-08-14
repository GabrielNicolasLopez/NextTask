import { Task, isOpenTask, isScheduled } from "../tasks/Task";
import { TaskAssistantSettings } from "../settings/Settings";
import { parseDate } from "../utils/DateUtils";
import { AvailabilityCalculator, BusyBlock } from "./AvailabilityCalculator";
import { PlanningProposal, SchedulingAlgorithm } from "./SchedulingAlgorithm";

export class Planner {
  constructor(private readonly getSettings: () => TaskAssistantSettings) {}

  propose(tasks: Task[], start: Date, end: Date, extraBusy: BusyBlock[] = []): PlanningProposal {
    const settings = this.getSettings();
    const busy = [...this.busyFromTasks(tasks), ...extraBusy];
    const free = AvailabilityCalculator.freeWindows(settings, start, end, busy);
    const candidates = tasks.filter((task) => {
      if (!isOpenTask(task) || task.status === "blocked") return false;
      if (isScheduled(task) && !task.schedule_missed) return false;
      return true;
    });

    return SchedulingAlgorithm.buildProposal(candidates, free, settings);
  }

  busyFromTasks(tasks: Task[]): BusyBlock[] {
    return tasks
      .filter((task) => isOpenTask(task) && isScheduled(task) && !task.schedule_missed)
      .map((task): BusyBlock | null => {
        const start = parseDate(task.scheduled_start);
        const end = parseDate(task.scheduled_end);
        if (!start || !end) return null;
        return { start, end, label: task.title };
      })
      .filter((block): block is BusyBlock => block !== null);
  }
}
