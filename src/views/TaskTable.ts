import { Menu, setIcon } from "obsidian";
import type TaskAssistantPlugin from "../main";
import { Task, isScheduled, priorityLabel, statusLabel } from "../tasks/Task";
import { formatDuration } from "../utils/DurationParser";
import { formatDate, formatDateTime, parseDate } from "../utils/DateUtils";
import { EditTaskModal } from "../modals/EditTaskModal";
import { ScheduleTaskModal } from "../modals/ScheduleTaskModal";

export class TaskTable {
  constructor(
    private readonly plugin: TaskAssistantPlugin,
    private readonly container: HTMLElement
  ) {}

  render(tasks: Task[]): void {
    this.container.empty();

    if (tasks.length === 0) {
      this.container.createDiv({
        cls: "task-assistant-empty",
        text: "No hay tareas para este filtro."
      });
      return;
    }

    const table = this.container.createEl("table", { cls: "task-assistant-table" });
    const head = table.createEl("thead").createEl("tr");
    ["", "Tarea", "Tiempo", "Prioridad", "Fecha", "Programada", ""].forEach((label) =>
      head.createEl("th", { text: label })
    );

    const body = table.createEl("tbody");
    for (const task of tasks) {
      const row = body.createEl("tr", { cls: rowClass(task) });
      this.renderCompletionCell(row, task);
      this.renderTitleCell(row, task);
      row.createEl("td", { text: formatDuration(task.duration) });
      row.createEl("td", { text: priorityLabel(task.priority) });
      row.createEl("td", { text: formatDate(task.deadline) });
      row.createEl("td", { text: isScheduled(task) ? formatDateTime(task.scheduled_start) : "-" });
      this.renderActionsCell(row, task);
      row.oncontextmenu = (event) => this.openContextMenu(event, task);
    }
  }

  private renderCompletionCell(row: HTMLTableRowElement, task: Task): void {
    const cell = row.createEl("td", { cls: "task-assistant-check-cell" });
    const checkbox = cell.createEl("input", {
      type: "checkbox",
      attr: {
        "aria-label": `Completar ${task.title}`
      }
    });
    checkbox.checked = task.status === "completed";
    checkbox.onchange = async () => {
      if (checkbox.checked) {
        await this.plugin.taskService.complete(task);
      } else {
        await this.plugin.taskService.reopen(task);
      }
      await this.plugin.refreshViews();
    };
  }

  private renderTitleCell(row: HTMLTableRowElement, task: Task): void {
    const cell = row.createEl("td", { cls: "task-assistant-title-cell" });
    const title = cell.createEl("button", {
      cls: "task-assistant-link-button",
      text: task.title
    });
    title.onclick = () => this.plugin.openTaskFile(task);
    const meta = cell.createDiv("task-assistant-task-meta");
    meta.createSpan({ text: statusLabel(task.status) });
    if (task.project) meta.createSpan({ text: task.project });
    if (task.context) meta.createSpan({ text: task.context });
    if (task.schedule_missed) meta.createSpan({ cls: "task-assistant-warning-text", text: "incumplida" });
  }

  private renderActionsCell(row: HTMLTableRowElement, task: Task): void {
    const cell = row.createEl("td", { cls: "task-assistant-actions-cell" });
    cell.appendChild(iconButton("pencil", "Editar", () => new EditTaskModal(this.plugin, task).open()));
    cell.appendChild(iconButton("calendar-plus", "Programar", () => new ScheduleTaskModal(this.plugin, task).open()));
    cell.appendChild(iconButton("copy", "Duplicar", async () => {
      await this.plugin.taskService.duplicate(task);
      await this.plugin.refreshViews();
    }));
    cell.appendChild(iconButton("trash-2", "Eliminar", async () => {
      if (!window.confirm(`Eliminar "${task.title}"?`)) return;
      await this.plugin.taskService.delete(task);
      await this.plugin.refreshViews();
    }));
  }

  private openContextMenu(event: MouseEvent, task: Task): void {
    event.preventDefault();
    const menu = new Menu();
    menu.addItem((item) => item.setTitle("Editar").setIcon("pencil").onClick(() => new EditTaskModal(this.plugin, task).open()));
    menu.addItem((item) => item.setTitle("Programar").setIcon("calendar-plus").onClick(() => new ScheduleTaskModal(this.plugin, task).open()));
    menu.addItem((item) => item.setTitle("Marcar completada").setIcon("check").onClick(async () => {
      await this.plugin.taskService.complete(task);
      await this.plugin.refreshViews();
    }));
    menu.addItem((item) => item.setTitle("Duplicar").setIcon("copy").onClick(async () => {
      await this.plugin.taskService.duplicate(task);
      await this.plugin.refreshViews();
    }));
    menu.addItem((item) => item.setTitle("Abrir nota").setIcon("file-text").onClick(() => this.plugin.openTaskFile(task)));
    menu.addItem((item) => item.setTitle("Copiar link").setIcon("link").onClick(async () => {
      await navigator.clipboard.writeText(`[[${task.source_path ?? task.title}]]`);
    }));
    menu.addSeparator();
    menu.addItem((item) => item.setTitle("Eliminar").setIcon("trash-2").onClick(async () => {
      if (!window.confirm(`Eliminar "${task.title}"?`)) return;
      await this.plugin.taskService.delete(task);
      await this.plugin.refreshViews();
    }));
    menu.showAtMouseEvent(event);
  }
}

function iconButton(icon: string, label: string, onClick: () => void | Promise<void>): HTMLButtonElement {
  const button = document.createElement("button");
  button.addClass("task-assistant-icon-button");
  button.setAttr("aria-label", label);
  button.setAttr("title", label);
  setIcon(button, icon);
  button.onclick = () => {
    void onClick();
  };
  return button;
}

function rowClass(task: Task): string {
  const classes = ["task-assistant-row"];
  const deadline = parseDate(task.deadline);
  if (task.status === "completed") classes.push("is-completed");
  if (task.schedule_missed) classes.push("is-missed");
  if (deadline && deadline.getTime() < Date.now() && task.status !== "completed") classes.push("is-overdue");
  return classes.join(" ");
}
