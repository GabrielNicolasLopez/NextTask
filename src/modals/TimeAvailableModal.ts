import { Modal, Setting } from "obsidian";
import type TaskAssistantPlugin from "../main";
import { TaskEnergy, TASK_ENERGIES, priorityLabel } from "../tasks/Task";
import { TimeCombinationSolver } from "../planner/TimeCombinationSolver";
import { formatDuration } from "../utils/DurationParser";

export class TimeAvailableModal extends Modal {
  constructor(private readonly plugin: TaskAssistantPlugin) {
    super(plugin.app);
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("task-assistant-modal");
    contentEl.createEl("h2", { text: "Tengo X minutos" });

    let minutes = String(this.plugin.settings.defaultDuration);
    let energy: TaskEnergy | "" = "";
    let context = "";
    const resultEl = contentEl.createDiv("task-assistant-time-result");

    new Setting(contentEl)
      .setName("Minutos")
      .addText((text) => {
        text.inputEl.type = "number";
        text.setValue(minutes).onChange((value) => (minutes = value));
      });

    new Setting(contentEl)
      .setName("Energia")
      .addDropdown((dropdown) => {
        dropdown.addOption("", "Cualquiera");
        for (const item of TASK_ENERGIES) dropdown.addOption(item, item);
        dropdown.setValue(energy).onChange((value) => (energy = value as TaskEnergy | ""));
      });

    new Setting(contentEl)
      .setName("Contexto")
      .addText((text) => text.setValue(context).onChange((value) => (context = value)));

    new Setting(contentEl)
      .addButton((button) =>
        button.setButtonText("Buscar tareas").setCta().onClick(async () => {
          await this.plugin.taskService.refresh();
          const parsed = Number(minutes);
          resultEl.empty();
          if (!Number.isFinite(parsed) || parsed <= 0) {
            resultEl.createEl("p", { text: "Minutos invalidos." });
            return;
          }

          const result = TimeCombinationSolver.solve(this.plugin.taskService.actionableTasks(), {
            minutes: Math.round(parsed),
            energy: energy || undefined,
            context
          });

          resultEl.createEl("h3", { text: "Tareas que entran" });
          if (result.singleTasks.length === 0) {
            resultEl.createEl("p", { text: "No hay tareas para ese bloque." });
          }
          for (const task of result.singleTasks) {
            const row = resultEl.createDiv("task-assistant-time-row");
            row.createSpan({ text: task.title });
            row.createSpan({ text: `${formatDuration(task.duration)} - ${priorityLabel(task.priority)}` });
            row.onclick = () => this.plugin.openTaskFile(task);
          }

          resultEl.createEl("h3", { text: `Aprovechar bloque (${formatDuration(result.totalMinutes)})` });
          for (const task of result.combination) {
            const row = resultEl.createDiv("task-assistant-time-row task-assistant-combo-row");
            row.createSpan({ text: task.title });
            row.createSpan({ text: formatDuration(task.duration) });
          }
        })
      )
      .addButton((button) => button.setButtonText("Cerrar").onClick(() => this.close()));
  }
}
