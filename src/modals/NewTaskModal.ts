import { Modal, Notice, Setting } from "obsidian";
import type TaskAssistantPlugin from "../main";
import { TaskEnergy, TaskPriority, TASK_ENERGIES, TASK_PRIORITIES } from "../tasks/Task";
import { parseDuration } from "../utils/DurationParser";
import { dateInputToIso } from "../utils/DateUtils";

export interface NewTaskDefaults {
  title?: string;
  description?: string;
  source_note?: string;
}

export class NewTaskModal extends Modal {
  constructor(
    private readonly plugin: TaskAssistantPlugin,
    private readonly defaults: NewTaskDefaults = {}
  ) {
    super(plugin.app);
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("task-assistant-modal");
    contentEl.createEl("h2", { text: "Nueva tarea" });

    let title = this.defaults.title ?? "";
    let description = this.defaults.description ?? "";
    let duration = String(this.plugin.settings.defaultDuration);
    let priority = this.plugin.settings.defaultPriority;
    let deadlineDate = "";
    let deadlineTime = "";
    let project = "";
    let category = "";
    let tags = "";
    let energy = this.plugin.settings.defaultEnergy ?? "";
    let context = this.plugin.settings.defaultContext;
    let dependencies = "";

    new Setting(contentEl)
      .setName("Nombre")
      .addText((text) => {
        text.setValue(title).onChange((value) => (title = value));
        text.inputEl.focus();
      });

    new Setting(contentEl)
      .setName("Descripcion")
      .addTextArea((text) =>
        text
          .setValue(description)
          .onChange((value) => (description = value))
      );

    new Setting(contentEl)
      .setName("Duracion")
      .setDesc("Ej: 30m, 1h, 1h 15m.")
      .addText((text) => text.setValue(duration).onChange((value) => (duration = value)));

    new Setting(contentEl)
      .setName("Prioridad")
      .addDropdown((dropdown) => {
        for (const item of TASK_PRIORITIES) dropdown.addOption(item, labelPriority(item));
        dropdown.setValue(priority).onChange((value) => (priority = value as TaskPriority));
      });

    new Setting(contentEl)
      .setName("Deadline")
      .addText((text) => {
        text.inputEl.type = "date";
        text.onChange((value) => (deadlineDate = value));
      })
      .addText((text) => {
        text.inputEl.type = "time";
        text.onChange((value) => (deadlineTime = value));
      });

    new Setting(contentEl)
      .setName("Proyecto")
      .addText((text) => text.setValue(project).onChange((value) => (project = value)));

    new Setting(contentEl)
      .setName("Categoria")
      .addText((text) => text.setValue(category).onChange((value) => (category = value)));

    new Setting(contentEl)
      .setName("Tags")
      .setDesc("Separados por coma.")
      .addText((text) => text.setValue(tags).onChange((value) => (tags = value)));

    new Setting(contentEl)
      .setName("Energia")
      .addDropdown((dropdown) => {
        dropdown.addOption("", "Sin filtro");
        for (const item of TASK_ENERGIES) dropdown.addOption(item, labelEnergy(item));
        dropdown.setValue(energy).onChange((value) => (energy = value as TaskEnergy | ""));
      });

    new Setting(contentEl)
      .setName("Contexto")
      .addText((text) => text.setValue(context).onChange((value) => (context = value)));

    new Setting(contentEl)
      .setName("Dependencias")
      .setDesc("IDs separados por coma.")
      .addText((text) => text.setValue(dependencies).onChange((value) => (dependencies = value)));

    new Setting(contentEl)
      .addButton((button) =>
        button
          .setButtonText("Crear")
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

            const deadline = deadlineDate && deadlineTime ? dateInputToIso(deadlineDate, deadlineTime) : undefined;
            await this.plugin.taskService.create({
              title,
              description,
              duration: parsedDuration,
              priority,
              deadline,
              project,
              category,
              tags: splitList(tags),
              energy: energy || undefined,
              context,
              dependencies: splitList(dependencies),
              source_note: this.defaults.source_note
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

function labelPriority(priority: TaskPriority): string {
  switch (priority) {
    case "low":
      return "Baja";
    case "normal":
      return "Normal";
    case "high":
      return "Alta";
    case "critical":
      return "Critica";
  }
}

function labelEnergy(energy: TaskEnergy): string {
  switch (energy) {
    case "low":
      return "Baja";
    case "medium":
      return "Media";
    case "high":
      return "Alta";
  }
}
