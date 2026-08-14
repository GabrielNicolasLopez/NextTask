import { Modal, Setting } from "obsidian";
import type TaskAssistantPlugin from "../main";
import { PlanningProposal, SchedulingAlgorithm } from "../planner/SchedulingAlgorithm";
import { formatDateTime, toLocalIso } from "../utils/DateUtils";
import { formatDuration } from "../utils/DurationParser";

export class PlanningProposalModal extends Modal {
  constructor(
    private readonly plugin: TaskAssistantPlugin,
    private readonly proposal: PlanningProposal
  ) {
    super(plugin.app);
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("task-assistant-modal");
    contentEl.createEl("h2", { text: "Propuesta" });

    const scheduledEl = contentEl.createDiv("task-assistant-proposal-list");
    scheduledEl.createEl("h3", { text: "A programar" });

    if (this.proposal.scheduled.length === 0) {
      scheduledEl.createEl("p", { text: "No hay tareas que entren en ventanas disponibles." });
    }

    for (const item of this.proposal.scheduled) {
      const row = scheduledEl.createDiv("task-assistant-proposal-row");
      row.createSpan({ text: `${formatDateTime(toLocalIso(item.start))} - ${formatDateTime(toLocalIso(item.end))}` });
      row.createSpan({ text: item.task.title });
      row.createSpan({ text: formatDuration(item.task.duration) });
    }

    const unscheduledEl = contentEl.createDiv("task-assistant-proposal-list");
    unscheduledEl.createEl("h3", { text: "No fue posible" });
    if (this.proposal.unscheduled.length === 0) {
      unscheduledEl.createEl("p", { text: "Todas las tareas candidatas entran." });
    }
    for (const item of this.proposal.unscheduled) {
      const row = unscheduledEl.createDiv("task-assistant-proposal-row task-assistant-unscheduled-row");
      row.createSpan({ text: item.task.title });
      row.createSpan({ text: item.reason });
    }

    new Setting(contentEl)
      .addButton((button) =>
        button
          .setButtonText("Crear bloques locales")
          .setCta()
          .onClick(async () => {
            for (const item of this.proposal.scheduled) {
              await this.plugin.taskService.update(
                SchedulingAlgorithm.applyProposal(item.task, item)
              );
            }
            await this.plugin.refreshViews();
            this.close();
          })
      )
      .addButton((button) => button.setButtonText("Cancelar").onClick(() => this.close()));
  }
}
