import { Modal, Notice, Setting } from "obsidian";
import type TaskAssistantPlugin from "../main";
import { Task } from "../tasks/Task";
import { addMinutes, parseDate, toInputDate, toInputTime, combineDateAndTime, toLocalIso } from "../utils/DateUtils";
import { formatDuration } from "../utils/DurationParser";

export class ScheduleTaskModal extends Modal {
  constructor(
    private readonly plugin: TaskAssistantPlugin,
    private readonly task: Task
  ) {
    super(plugin.app);
  }

  onOpen(): void {
    const { contentEl } = this;
    const defaultStart = parseDate(this.task.scheduled_start) ?? new Date();
    contentEl.empty();
    contentEl.addClass("task-assistant-modal");
    contentEl.createEl("h2", { text: "Programar tarea" });
    contentEl.createEl("p", {
      text: `${this.task.title} - ${formatDuration(this.task.duration)}`
    });

    let dateValue = toInputDate(defaultStart);
    let timeValue = toInputTime(defaultStart);

    new Setting(contentEl)
      .setName("Inicio")
      .addText((text) => {
        text.inputEl.type = "date";
        text.setValue(dateValue).onChange((value) => (dateValue = value));
      })
      .addText((text) => {
        text.inputEl.type = "time";
        text.setValue(timeValue).onChange((value) => (timeValue = value));
      });

    new Setting(contentEl)
      .addButton((button) =>
        button
          .setButtonText("Guardar")
          .setCta()
          .onClick(async () => {
            const start = combineDateAndTime(dateValue, timeValue);
            if (!start) {
              new Notice("Fecha u hora invalida.");
              return;
            }

            const end = addMinutes(start, this.task.duration);
            await this.plugin.taskService.update({
              ...this.task,
              status: this.task.status === "completed" || this.task.status === "cancelled" ? this.task.status : "scheduled",
              scheduled_start: toLocalIso(start),
              scheduled_end: toLocalIso(end),
              schedule_source: "manual",
              schedule_missed: false
            });
            await this.plugin.refreshViews();
            this.close();
          })
      )
      .addButton((button) =>
        button.setButtonText("Quitar horario").onClick(async () => {
          await this.plugin.taskService.update({
            ...this.task,
            status: this.task.status === "scheduled" ? "pending" : this.task.status,
            scheduled_start: undefined,
            scheduled_end: undefined,
            schedule_source: undefined,
            schedule_missed: false,
            google_event_id: undefined,
            google_calendar_id: undefined
          });
          await this.plugin.refreshViews();
          this.close();
        })
      )
      .addButton((button) => button.setButtonText("Cancelar").onClick(() => this.close()));
  }
}
