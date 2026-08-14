import { ItemView, WorkspaceLeaf, setIcon } from "obsidian";
import type TaskAssistantPlugin from "../main";
import { TaskFilter } from "../tasks/TaskService";
import { formatDuration } from "../utils/DurationParser";
import { NewTaskModal } from "../modals/NewTaskModal";
import { TimeAvailableModal } from "../modals/TimeAvailableModal";
import { TaskTable } from "./TaskTable";

export const TASK_ASSISTANT_VIEW_TYPE = "task-assistant-view";

const FILTERS: { id: TaskFilter; label: string }[] = [
  { id: "all", label: "Todas" },
  { id: "today", label: "Hoy" },
  { id: "quick", label: "Rapidas" },
  { id: "unscheduled", label: "Sin programar" },
  { id: "overdue", label: "Vencidas" },
  { id: "scheduled", label: "Programadas" },
  { id: "completed", label: "Completadas" },
  { id: "rescheduled", label: "Reprogramadas" }
];

export class TaskDashboardView extends ItemView {
  private filter: TaskFilter = "quick";
  private query = "";

  constructor(
    leaf: WorkspaceLeaf,
    private readonly plugin: TaskAssistantPlugin
  ) {
    super(leaf);
  }

  getViewType(): string {
    return TASK_ASSISTANT_VIEW_TYPE;
  }

  getDisplayText(): string {
    return "Task Assistant";
  }

  getIcon(): string {
    return "list-checks";
  }

  async onOpen(): Promise<void> {
    await this.plugin.taskService.refresh();
    this.render();
  }

  async refresh(): Promise<void> {
    await this.plugin.taskService.refresh();
    this.render();
  }

  render(): void {
    const root = this.containerEl.children[1] as HTMLElement;
    root.empty();
    root.addClass("task-assistant-view");

    this.renderHeader(root);
    this.renderQuickCapture(root);
    this.renderToolbar(root);

    const tableContainer = root.createDiv("task-assistant-table-wrap");
    this.renderTable(tableContainer);
  }

  private renderHeader(root: HTMLElement): void {
    const stats = this.plugin.taskService.stats();
    const header = root.createDiv("task-assistant-header");
    const titleBlock = header.createDiv("task-assistant-title-block");
    titleBlock.createEl("h1", { text: "Task Assistant" });
    titleBlock.createEl("p", {
      text: `${stats.pending} pendientes - ${formatDuration(stats.pendingMinutes)} de trabajo`
    });

    const metrics = header.createDiv("task-assistant-metrics");
    metric(metrics, "Hoy", String(stats.scheduledToday));
    metric(metrics, "Vencidas", String(stats.overdue));
    metric(metrics, "Sin hora", String(stats.unscheduled));
    metric(metrics, "Hechas hoy", String(stats.completedToday));
    metric(metrics, "Reprog.", String(stats.rescheduled));
  }

  private renderQuickCapture(root: HTMLElement): void {
    const capture = root.createDiv("task-assistant-capture");
    const input = capture.createEl("input", {
      type: "text",
      placeholder: "Agregar tarea... Ej: Comprar tornillos / 10m / alta"
    });
    const button = capture.createEl("button", { cls: "mod-cta", text: "Agregar" });

    const submit = async () => {
      const value = input.value.trim();
      if (!value) return;
      await this.plugin.taskService.createFromQuickCapture(value);
      input.value = "";
      await this.refresh();
    };

    input.onkeydown = (event) => {
      if (event.key === "Enter") void submit();
    };
    button.onclick = () => void submit();
  }

  private renderToolbar(root: HTMLElement): void {
    const toolbar = root.createDiv("task-assistant-toolbar");
    toolbar.appendChild(iconAction("plus", "Nueva tarea", () => new NewTaskModal(this.plugin).open(), "Nueva tarea"));
    toolbar.appendChild(iconAction("clock", "Tengo X minutos", () => new TimeAvailableModal(this.plugin).open(), "Tengo 30 min"));
    toolbar.appendChild(iconAction("calendar-clock", "Planificar", () => void this.plugin.planToday(), "Planificar"));
    toolbar.appendChild(iconAction("refresh-cw", "Replanificar", () => void this.plugin.rescheduleMissed(), "Replanificar"));

    const search = toolbar.createEl("input", {
      type: "search",
      placeholder: "Buscar"
    });
    search.value = this.query;
    search.oninput = () => {
      this.query = search.value;
      const tableContainer = root.querySelector(".task-assistant-table-wrap");
      if (tableContainer instanceof HTMLElement) {
        this.renderTable(tableContainer);
      }
    };

    const filters = root.createDiv("task-assistant-filters");
    for (const filter of FILTERS) {
      const button = filters.createEl("button", {
        text: filter.label,
        cls: filter.id === this.filter ? "is-active" : ""
      });
      button.onclick = () => {
        this.filter = filter.id;
        this.render();
      };
    }
  }

  private renderTable(container: HTMLElement): void {
    const tasks = this.plugin.taskService.filtered(this.filter, this.query);
    new TaskTable(this.plugin, container).render(tasks);
  }
}

function metric(parent: HTMLElement, label: string, value: string): void {
  const item = parent.createDiv("task-assistant-metric");
  item.createSpan({ cls: "task-assistant-metric-value", text: value });
  item.createSpan({ cls: "task-assistant-metric-label", text: label });
}

function iconAction(icon: string, label: string, onClick: () => void, text: string): HTMLButtonElement {
  const button = document.createElement("button");
  button.addClass("task-assistant-action-button");
  button.setAttr("title", label);
  button.setAttr("aria-label", label);
  const iconSpan = button.createSpan("task-assistant-action-icon");
  setIcon(iconSpan, icon);
  button.createSpan({ text });
  button.onclick = onClick;
  return button;
}
