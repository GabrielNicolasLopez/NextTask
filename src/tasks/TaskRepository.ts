import { App, normalizePath, TFile, TFolder } from "obsidian";
import { CreateTaskInput, Task, normalizeDuration, normalizeEnergy, normalizePriority } from "./Task";
import { parseTaskMarkdown, serializeTask } from "./TaskSerializer";
import { TaskAssistantSettings } from "../settings/Settings";
import { createUuid } from "../utils/UUID";
import { nowIso } from "../utils/DateUtils";

export class TaskRepository {
  constructor(
    private readonly app: App,
    private readonly getSettings: () => TaskAssistantSettings
  ) {}

  async loadTasks(): Promise<Task[]> {
    const settings = this.getSettings();
    const folder = this.taskFolder();
    const files = this.app.vault
      .getMarkdownFiles()
      .filter((file) => file.path.startsWith(`${folder}/`));
    const tasks: Task[] = [];

    for (const file of files) {
      const content = await this.app.vault.read(file);
      const task = parseTaskMarkdown(content, file.path, settings.defaultDuration);
      if (task) tasks.push(task);
    }

    return tasks;
  }

  async createTask(input: CreateTaskInput): Promise<Task> {
    await this.ensureTaskFolder();

    const settings = this.getSettings();
    const now = nowIso();
    const id = createUuid();
    const path = `${this.taskFolder()}/${id}.md`;
    const task: Task = {
      id,
      title: input.title.trim(),
      duration: normalizeDuration(input.duration, settings.defaultDuration),
      status: input.scheduled_start && input.scheduled_end ? "scheduled" : "pending",
      priority: normalizePriority(input.priority ?? settings.defaultPriority),
      description: input.description?.trim() ?? "",
      deadline: input.deadline,
      project: input.project?.trim() || undefined,
      category: input.category?.trim() || undefined,
      tags: input.tags ?? [],
      energy: normalizeEnergy(input.energy),
      context: input.context?.trim() || undefined,
      dependencies: input.dependencies ?? [],
      scheduled_start: input.scheduled_start,
      scheduled_end: input.scheduled_end,
      schedule_source: input.schedule_source,
      schedule_missed: false,
      reschedule_count: 0,
      created_at: now,
      updated_at: now,
      source_note: input.source_note,
      source_path: path
    };

    await this.app.vault.create(path, serializeTask(task));
    return task;
  }

  async updateTask(task: Task): Promise<Task> {
    const existing = await this.getTaskFile(task);
    const updated: Task = {
      ...task,
      updated_at: nowIso(),
      source_path: existing.path
    };
    await this.app.vault.modify(existing, serializeTask(updated));
    return updated;
  }

  async deleteTask(task: Task): Promise<void> {
    const file = await this.getTaskFile(task);
    await this.app.vault.delete(file);
  }

  async ensureTaskFolder(): Promise<void> {
    const path = this.taskFolder();
    const parts = path.split("/").filter(Boolean);
    let current = "";

    for (const part of parts) {
      current = current ? `${current}/${part}` : part;
      const exists = await this.app.vault.adapter.exists(current);
      if (!exists) {
        await this.app.vault.createFolder(current);
      }
    }
  }

  taskFolder(): string {
    return normalizePath(this.getSettings().taskFolder || "Task Assistant/Tasks").replace(/\/$/, "");
  }

  isTaskPath(path: string): boolean {
    const folder = this.taskFolder();
    return normalizePath(path).startsWith(`${folder}/`);
  }

  private async getTaskFile(task: Task): Promise<TFile> {
    const path = task.source_path ?? `${this.taskFolder()}/${task.id}.md`;
    const abstractFile = this.app.vault.getAbstractFileByPath(path);
    if (abstractFile instanceof TFile) return abstractFile;
    if (abstractFile instanceof TFolder) {
      throw new Error(`Task path is folder: ${path}`);
    }
    throw new Error(`Task file not found: ${path}`);
  }
}
