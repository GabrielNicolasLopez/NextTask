import { MarkdownView, Notice, Plugin, TFile } from "obsidian";
import { TaskAssistantSettings, normalizeSettings } from "./settings/Settings";
import { TaskAssistantSettingTab } from "./settings/SettingsTab";
import { TaskRepository } from "./tasks/TaskRepository";
import { TaskService, notifyError } from "./tasks/TaskService";
import { Planner } from "./planner/Planner";
import { ReschedulingService } from "./planner/ReschedulingService";
import { CalendarSync } from "./calendar/CalendarSync";
import { OfflineGoogleCalendarClient } from "./calendar/GoogleCalendarClient";
import { Task } from "./tasks/Task";
import { endOfDay } from "./utils/DateUtils";
import { NewTaskModal } from "./modals/NewTaskModal";
import { TimeAvailableModal } from "./modals/TimeAvailableModal";
import { PlanningProposalModal } from "./modals/PlanningProposalModal";
import { TASK_ASSISTANT_VIEW_TYPE, TaskDashboardView } from "./views/TaskDashboardView";

export default class TaskAssistantPlugin extends Plugin {
  settings: TaskAssistantSettings = normalizeSettings(null);
  repository!: TaskRepository;
  taskService!: TaskService;
  planner!: Planner;
  reschedulingService!: ReschedulingService;
  calendarSync!: CalendarSync;
  private syncTimerId?: number;

  async onload(): Promise<void> {
    await this.loadSettings();

    this.repository = new TaskRepository(this.app, () => this.settings);
    this.taskService = new TaskService(this.repository, () => this.settings);
    this.planner = new Planner(() => this.settings);
    this.reschedulingService = new ReschedulingService(this.taskService, this.planner, () => this.settings);
    this.calendarSync = new CalendarSync(new OfflineGoogleCalendarClient());

    this.registerView(
      TASK_ASSISTANT_VIEW_TYPE,
      (leaf) => new TaskDashboardView(leaf, this)
    );

    this.addRibbonIcon("list-checks", "Abrir Task Assistant", () => {
      void this.activateView();
    });

    this.addCommands();
    this.addSettingTab(new TaskAssistantSettingTab(this));
    this.registerTaskFileEvents();

    this.app.workspace.onLayoutReady(() => {
      void this.onLayoutReady();
    });
  }

  onunload(): void {
    if (this.syncTimerId !== undefined) {
      window.clearInterval(this.syncTimerId);
      this.syncTimerId = undefined;
    }
  }

  async loadSettings(): Promise<void> {
    this.settings = normalizeSettings(await this.loadData());
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }

  async activateView(): Promise<void> {
    const existing = this.app.workspace.getLeavesOfType(TASK_ASSISTANT_VIEW_TYPE)[0];
    if (existing) {
      this.app.workspace.revealLeaf(existing);
      return;
    }

    const leaf = this.app.workspace.getLeaf(true);
    await leaf.setViewState({
      type: TASK_ASSISTANT_VIEW_TYPE,
      active: true
    });
    this.app.workspace.revealLeaf(leaf);
  }

  async refreshViews(): Promise<void> {
    const leaves = this.app.workspace.getLeavesOfType(TASK_ASSISTANT_VIEW_TYPE);
    for (const leaf of leaves) {
      if (leaf.view instanceof TaskDashboardView) {
        await leaf.view.refresh();
      }
    }
  }

  async openTaskFile(task: Task): Promise<void> {
    if (!task.source_path) {
      new Notice("Tarea sin archivo asociado.");
      return;
    }

    const file = this.app.vault.getAbstractFileByPath(task.source_path);
    if (!(file instanceof TFile)) {
      new Notice("Archivo de tarea no encontrado.");
      return;
    }

    await this.app.workspace.getLeaf(false).openFile(file);
  }

  async planToday(): Promise<void> {
    await this.taskService.refresh();
    const now = new Date();
    const proposal = this.planner.propose(this.taskService.getAll(), now, endOfDay(now));
    new PlanningProposalModal(this, proposal).open();
  }

  async rescheduleMissed(showWhenEmpty = true): Promise<void> {
    try {
      await this.taskService.refresh();
      const result = await this.reschedulingService.markAndMaybeReschedule();
      await this.refreshViews();
      if (showWhenEmpty && result.missed.length === 0) {
        new Notice("No hay tareas incumplidas.");
      }
    } catch (error) {
      notifyError(error);
    }
  }

  async syncCalendar(): Promise<void> {
    try {
      await this.calendarSync.syncNow();
    } catch (error) {
      notifyError(error);
    }
  }

  resetSyncTimer(): void {
    if (this.syncTimerId !== undefined) {
      window.clearInterval(this.syncTimerId);
      this.syncTimerId = undefined;
    }

    const interval = this.settings.syncIntervalMinutes;
    if (interval > 0) {
      this.syncTimerId = window.setInterval(() => {
        void this.syncCalendar();
      }, interval * 60 * 1000);
      this.registerInterval(this.syncTimerId);
    }
  }

  private addCommands(): void {
    this.addCommand({
      id: "open-task-assistant",
      name: "Abrir",
      callback: () => void this.activateView()
    });

    this.addCommand({
      id: "new-task",
      name: "Nueva tarea",
      callback: () => new NewTaskModal(this).open()
    });

    this.addCommand({
      id: "time-available",
      name: "Tengo X minutos",
      callback: () => new TimeAvailableModal(this).open()
    });

    this.addCommand({
      id: "plan-today",
      name: "Planificar hoy",
      callback: () => void this.planToday()
    });

    this.addCommand({
      id: "reschedule-missed",
      name: "Replanificar pendientes",
      callback: () => void this.rescheduleMissed()
    });

    this.addCommand({
      id: "sync-google-calendar",
      name: "Sincronizar Google Calendar",
      callback: () => void this.syncCalendar()
    });

    this.addCommand({
      id: "create-task-from-selection",
      name: "Crear tarea desde seleccion",
      editorCallback: (_editor, view) => {
        const markdownView = view instanceof MarkdownView ? view : this.app.workspace.getActiveViewOfType(MarkdownView);
        const selected = markdownView?.editor.getSelection().trim() ?? "";
        if (!selected) {
          new Notice("Seleccion vacia.");
          return;
        }

        const title = selected.split(/\r?\n/)[0].slice(0, 120);
        const source = markdownView?.file
          ? this.app.fileManager.generateMarkdownLink(markdownView.file, "")
          : undefined;
        new NewTaskModal(this, {
          title,
          description: selected,
          source_note: source
        }).open();
      }
    });
  }

  private registerTaskFileEvents(): void {
    const maybeRefresh = (file: unknown) => {
      if (file instanceof TFile && this.repository.isTaskPath(file.path)) {
        window.setTimeout(() => {
          void this.refreshViews();
        }, 100);
      }
    };

    this.registerEvent(this.app.vault.on("create", maybeRefresh));
    this.registerEvent(this.app.vault.on("modify", maybeRefresh));
    this.registerEvent(this.app.vault.on("delete", maybeRefresh));
  }

  private async onLayoutReady(): Promise<void> {
    try {
      await this.repository.ensureTaskFolder();
      await this.taskService.refresh();
      if (this.settings.openOnStartup) await this.activateView();
      if (this.settings.syncOnStartup) await this.syncCalendar();
      await this.rescheduleMissed(false);
      this.resetSyncTimer();
    } catch (error) {
      notifyError(error);
    }
  }
}
