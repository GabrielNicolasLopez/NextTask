import { Notice } from "obsidian";
import { TaskRepository } from "./TaskRepository";
import { parseQuickTask } from "./TaskParser";
import { Task, CreateTaskInput, isOpenTask, isScheduled, priorityWeight } from "./Task";
import { nowIso, parseDate, isSameDay } from "../utils/DateUtils";
import { TaskAssistantSettings } from "../settings/Settings";

export type TaskFilter =
  | "all"
  | "today"
  | "quick"
  | "unscheduled"
  | "overdue"
  | "scheduled"
  | "completed"
  | "rescheduled";

export interface TaskStats {
  pending: number;
  pendingMinutes: number;
  scheduledToday: number;
  unscheduled: number;
  overdue: number;
  completedToday: number;
  rescheduled: number;
}

export class TaskService {
  private tasks: Task[] = [];

  constructor(
    private readonly repository: TaskRepository,
    private readonly getSettings: () => TaskAssistantSettings
  ) {}

  async refresh(): Promise<Task[]> {
    this.tasks = await this.repository.loadTasks();
    this.sortTasks(this.tasks);
    return this.tasks;
  }

  getAll(): Task[] {
    return [...this.tasks];
  }

  async create(input: CreateTaskInput): Promise<Task> {
    if (!input.title.trim()) {
      throw new Error("Task title is required.");
    }
    const task = await this.repository.createTask(input);
    this.tasks.push(task);
    this.sortTasks(this.tasks);
    return task;
  }

  async createFromQuickCapture(input: string): Promise<Task> {
    const parsed = parseQuickTask(input, this.getSettings().defaultDuration);
    return this.create(parsed);
  }

  async update(task: Task): Promise<Task> {
    const updated = await this.repository.updateTask(task);
    this.tasks = this.tasks.map((item) => (item.id === updated.id ? updated : item));
    this.sortTasks(this.tasks);
    return updated;
  }

  async complete(task: Task): Promise<Task> {
    return this.update({
      ...task,
      status: "completed",
      completed_at: nowIso()
    });
  }

  async reopen(task: Task): Promise<Task> {
    return this.update({
      ...task,
      status: isScheduled(task) ? "scheduled" : "pending",
      completed_at: undefined
    });
  }

  async delete(task: Task): Promise<void> {
    await this.repository.deleteTask(task);
    this.tasks = this.tasks.filter((item) => item.id !== task.id);
  }

  async duplicate(task: Task): Promise<Task> {
    return this.create({
      ...task,
      title: `${task.title} copia`,
      status: undefined,
      scheduled_start: undefined,
      scheduled_end: undefined,
      google_calendar_id: undefined,
      google_event_id: undefined,
      completed_at: undefined
    } as CreateTaskInput);
  }

  stats(): TaskStats {
    const now = new Date();
    const openTasks = this.tasks.filter(isOpenTask);
    const completedToday = this.tasks.filter((task) => {
      const completed = parseDate(task.completed_at);
      return task.status === "completed" && completed && isSameDay(completed, now);
    });

    return {
      pending: openTasks.length,
      pendingMinutes: openTasks.reduce((sum, task) => sum + task.duration, 0),
      scheduledToday: openTasks.filter((task) => {
        const start = parseDate(task.scheduled_start);
        return start && isSameDay(start, now);
      }).length,
      unscheduled: openTasks.filter((task) => !isScheduled(task)).length,
      overdue: openTasks.filter((task) => {
        const deadline = parseDate(task.deadline);
        return deadline ? deadline.getTime() < now.getTime() : false;
      }).length,
      completedToday: completedToday.length,
      rescheduled: openTasks.filter((task) => task.reschedule_count > 0 || task.schedule_missed).length
    };
  }

  filtered(filter: TaskFilter, query: string): Task[] {
    const now = new Date();
    const normalizedQuery = query.trim().toLowerCase();
    let result = this.tasks.filter((task) => {
      if (this.getSettings().showCompleted) return true;
      return task.status !== "completed";
    });

    switch (filter) {
      case "today":
        result = result.filter((task) => {
          const start = parseDate(task.scheduled_start);
          const deadline = parseDate(task.deadline);
          return (
            (start && isSameDay(start, now)) ||
            (deadline && (isSameDay(deadline, now) || deadline.getTime() < now.getTime())) ||
            task.schedule_missed
          );
        });
        break;
      case "quick":
        result = result.filter((task) => isOpenTask(task));
        result.sort((a, b) => a.duration - b.duration);
        break;
      case "unscheduled":
        result = result.filter((task) => isOpenTask(task) && !isScheduled(task));
        break;
      case "overdue":
        result = result.filter((task) => {
          const deadline = parseDate(task.deadline);
          return isOpenTask(task) && deadline !== null && deadline.getTime() < now.getTime();
        });
        break;
      case "scheduled":
        result = result.filter((task) => isOpenTask(task) && isScheduled(task));
        break;
      case "completed":
        result = result.filter((task) => task.status === "completed");
        break;
      case "rescheduled":
        result = result.filter((task) => isOpenTask(task) && (task.reschedule_count > 0 || task.schedule_missed));
        break;
      case "all":
        break;
    }

    if (normalizedQuery) {
      result = result.filter((task) => searchableText(task).includes(normalizedQuery));
    }

    this.sortTasks(result);
    if (filter === "quick") result.sort((a, b) => a.duration - b.duration);
    return result;
  }

  actionableTasks(): Task[] {
    const completedIds = new Set(
      this.tasks.filter((task) => task.status === "completed").map((task) => task.id)
    );

    return this.tasks.filter((task) => {
      if (!isOpenTask(task) || task.status === "blocked") return false;
      return task.dependencies.every((dependency) => completedIds.has(dependency));
    });
  }

  private sortTasks(tasks: Task[]): void {
    const sort = this.getSettings().defaultSort;
    tasks.sort((a, b) => {
      switch (sort) {
        case "duration_desc":
          return b.duration - a.duration;
        case "priority":
          return priorityWeight(b.priority) - priorityWeight(a.priority);
        case "deadline":
          return compareDate(a.deadline, b.deadline);
        case "created":
          return compareDate(a.created_at, b.created_at);
        case "scheduled":
          return compareDate(a.scheduled_start, b.scheduled_start);
        case "project":
          return (a.project ?? "").localeCompare(b.project ?? "");
        case "status":
          return a.status.localeCompare(b.status);
        case "duration_asc":
        default:
          return a.duration - b.duration;
      }
    });
  }
}

function compareDate(left?: string, right?: string): number {
  const leftDate = parseDate(left);
  const rightDate = parseDate(right);
  if (!leftDate && !rightDate) return 0;
  if (!leftDate) return 1;
  if (!rightDate) return -1;
  return leftDate.getTime() - rightDate.getTime();
}

function searchableText(task: Task): string {
  return [
    task.title,
    task.description,
    task.project,
    task.category,
    task.context,
    task.tags.join(" ")
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

export function notifyError(error: unknown): void {
  const message = error instanceof Error ? error.message : String(error);
  new Notice(message);
}
