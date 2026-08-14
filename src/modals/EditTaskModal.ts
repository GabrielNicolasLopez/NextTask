import { Modal, Notice, Setting } from "obsidian";
import type TaskAssistantPlugin from "../main";
import {
  Task,
  TaskEnergy,
  TaskPriority,
  TaskStatus,
  TASK_ENERGIES,
  TASK_PRIORITIES,
  TASK_STATUSES
} from "../tasks/Task";
import { parseDuration } from "../utils/DurationParser";
import { dateInputToIso, parseDate, toInputDate, toInputTime } from "../utils/DateUtils";

export class EditTaskModal extends Modal {
  constructor(
    private readonly plugin: TaskAssistantPlugin,
    private readonly task: Task
  ) {
    super(plugin.app);
  }

  onOpen(): void {
    const { contentEl } = this;
    const deadline = parseDate(this.task.deadline);
    contentEl.empty();
    contentEl.addClass("task-assistant-modal");
    contentEl.createEl("h2", { text: "Editar tarea" });

    let title = this.task.title;
    let description = this.task.description;
    let duration = String(this.task.duration);
    let status = this.task.status;
    let priority = this.task.priority;
    let deadlineDate = deadline ? toInputDate(deadline) : "";
    let deadlineTime = deadline ? toInputTime(deadline) : "";
    let project = this.task.project ?? "";
    let category = this.task.category ?? "";
    let tags = this.task.tags.join(", ");
    let energy: TaskEnergy | "" = this.task.energy ?? "";
    let context = this.task.context ?? "";
    let dependencies = this.task.dependencies.join(", ");

    new Setting(contentEl)
      .setName("Nombre")
      .addText((text) => {
        text.setValue(title).onChange((value) => (title = value));
        text.inputEl.focus();
      });

    new Setting(contentEl)
      .setName("Descripcion")
      .addTextArea((text) => text.setValue(description).onChange((value) => (description = value)));

    new Setting(contentEl)
      .setName("Duracion")
      .addText((text) => text.setValue(duration).onChange((value) => (duration = value)));

    new Setting(contentEl)
      .setName("Estado")
      .addDropdown((dropdown) => {
        for (const item of TASK_STATUSES) dropdown.addOption(item, item);
        dropdown.setValue(status).onChange((value) => (status = value as TaskStatus));
      });

    new Setting(contentEl)
      .setName("Prioridad")
      .addDropdown((dropdown) => {
        for (const item of TASK_PRIORITIES) dropdown.addOption(item, item);
        dropdown.setValue(priority).onChange((value) => (priority = value as TaskPriority));
      });

    new Setting(contentEl)
      .setName("Deadline")
      .addText((text) => {
        text.inputEl.type = "date";
        text.setValue(deadlineDate).onChange((value) => (deadlineDate = value));
      })
      .addText((text) => {
        text.inputEl.type = "time";
        text.setValue(deadlineTime).onChange((value) => (deadlineTime = value));
      });

    new Setting(contentEl)
      .setName("Proyecto")
      .addText((text) => text.setValue(project).onChange((value) => (project = value)));

    new Setting(contentEl)
      .setName("Categoria")
      .addText((text) => text.setValue(category).onChange((value) => (category = value)));

    new Setting(contentEl)
      .setName("Tags")
      .addText((text) => text.setValue(tags).onChange((value) => (tags = value)));

    new Setting(contentEl)
      .setName("Energia")
      .addDropdown((dropdown) => {
        dropdown.addOption("", "Sin filtro");
        for (const item of TASK_ENERGIES) dropdown.addOption(item, item);
        dropdown.setValue(energy).onChange((value) => (energy = value as TaskEnergy | ""));
      });

    new Setting(contentEl)
      .setName("Contexto")
      .addText((text) => text.setValue(context).onChange((value) => (context = value)));

    new Setting(contentEl)
      .setName("Dependencias")
      .addText((text) => text.setValue(dependencies).onChange((value) => (dependencies = value)));

    new Setting(contentEl)
      .addButton((button) =>
        button
          .setButtonText("Guardar")
          .setCta()
          .onClick(async () => {
            const parsedDuration = parseDuration(duration);
            if (!title.trim()) {
              new Notice("Nombre requerido.");
              return;
            }
            if (!parsedDuration) {
              new Notice("Duracion invalida.");
              return;
            }

            const deadlineIso = deadlineDate && deadlineTime ? dateInputToIso(deadlineDate, deadlineTime) : undefined;
            await this.plugin.taskService.update({
              ...this.task,
              title,
              description,
              duration: parsedDuration,
              status,
              priority,
              deadline: deadlineIso,
              project: project || undefined,
              category: category || undefined,
              tags: splitList(tags),
              energy: energy || undefined,
              context: context || undefined,
              dependencies: splitList(dependencies)
            });
            await this.plugin.refreshViews();
            this.close();
          })
      )
      .addButton((button) => button.setButtonText("Cancelar").onClick(() => this.close()));
  }
}

function splitList(value: string): string[] {
  return value.split(",").map((item) => item.trim()).filter(Boolean);
}
