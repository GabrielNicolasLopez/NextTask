import { Notice, PluginSettingTab, Setting } from "obsidian";
import type TaskAssistantPlugin from "../main";
import { DAY_LABELS, DefaultSort, MissedTaskMode } from "./Settings";
import { TaskPriority, TASK_PRIORITIES } from "../tasks/Task";

export class TaskAssistantSettingTab extends PluginSettingTab {
  constructor(private readonly plugin: TaskAssistantPlugin) {
    super(plugin.app, plugin);
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.addClass("task-assistant-settings");

    containerEl.createEl("h2", { text: "Task Assistant" });

    new Setting(containerEl)
      .setName("Abrir al iniciar")
      .setDesc("Abre el dashboard cuando Obsidian termina de cargar.")
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.openOnStartup).onChange(async (value) => {
          this.plugin.settings.openOnStartup = value;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName("Mostrar completadas")
      .setDesc("Incluye tareas completadas fuera del filtro Completadas.")
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.showCompleted).onChange(async (value) => {
          this.plugin.settings.showCompleted = value;
          await this.plugin.saveSettings();
          await this.plugin.refreshViews();
        })
      );

    new Setting(containerEl)
      .setName("Carpeta de tareas")
      .setDesc("Cada tarea vive como un archivo Markdown independiente.")
      .addText((text) =>
        text.setValue(this.plugin.settings.taskFolder).onChange(async (value) => {
          this.plugin.settings.taskFolder = value.trim() || "Task Assistant/Tasks";
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName("Duracion predeterminada")
      .setDesc("Minutos usados por Quick Capture si no se indica duracion.")
      .addText((text) =>
        text.setValue(String(this.plugin.settings.defaultDuration)).onChange(async (value) => {
          const parsed = Number(value);
          if (Number.isFinite(parsed) && parsed > 0) {
            this.plugin.settings.defaultDuration = Math.round(parsed);
            await this.plugin.saveSettings();
          }
        })
      );

    new Setting(containerEl)
      .setName("Prioridad predeterminada")
      .addDropdown((dropdown) => {
        for (const priority of TASK_PRIORITIES) dropdown.addOption(priority, priorityLabel(priority));
        dropdown.setValue(this.plugin.settings.defaultPriority).onChange(async (value) => {
          this.plugin.settings.defaultPriority = value as TaskPriority;
          await this.plugin.saveSettings();
        });
      });

    new Setting(containerEl)
      .setName("Orden predeterminado")
      .addDropdown((dropdown) => {
        const options: Record<DefaultSort, string> = {
          duration_asc: "Duracion ascendente",
          duration_desc: "Duracion descendente",
          priority: "Prioridad",
          deadline: "Deadline",
          created: "Creacion",
          scheduled: "Proxima programacion",
          project: "Proyecto",
          status: "Estado"
        };
        for (const [value, label] of Object.entries(options)) dropdown.addOption(value, label);
        dropdown.setValue(this.plugin.settings.defaultSort).onChange(async (value) => {
          this.plugin.settings.defaultSort = value as DefaultSort;
          await this.plugin.saveSettings();
          await this.plugin.refreshViews();
        });
      });

    containerEl.createEl("h3", { text: "Planificacion" });

    for (const day of Object.keys(DAY_LABELS)) {
      const window = this.plugin.settings.planningWindows[day];
      new Setting(containerEl)
        .setName(DAY_LABELS[day])
        .addToggle((toggle) =>
          toggle.setValue(window.enabled).onChange(async (value) => {
            window.enabled = value;
            await this.plugin.saveSettings();
          })
        )
        .addText((text) =>
          text
            .setPlaceholder("08:00")
            .setValue(window.start)
            .onChange(async (value) => {
              window.start = value.trim();
              await this.plugin.saveSettings();
            })
        )
        .addText((text) =>
          text
            .setPlaceholder("23:00")
            .setValue(window.end)
            .onChange(async (value) => {
              window.end = value.trim();
              await this.plugin.saveSettings();
            })
        );
    }

    new Setting(containerEl)
      .setName("Buffer entre eventos")
      .setDesc("Minutos agregados antes y despues de bloques ocupados.")
      .addText((text) =>
        text.setValue(String(this.plugin.settings.bufferMinutes)).onChange(async (value) => {
          const parsed = Number(value);
          if (Number.isFinite(parsed) && parsed >= 0) {
            this.plugin.settings.bufferMinutes = Math.round(parsed);
            await this.plugin.saveSettings();
          }
        })
      );

    new Setting(containerEl)
      .setName("Maximo diario")
      .setDesc("Limite suave en minutos para propuestas automaticas.")
      .addText((text) =>
        text.setValue(String(this.plugin.settings.maxDailyMinutes)).onChange(async (value) => {
          const parsed = Number(value);
          if (Number.isFinite(parsed) && parsed > 0) {
            this.plugin.settings.maxDailyMinutes = Math.round(parsed);
            await this.plugin.saveSettings();
          }
        })
      );

    new Setting(containerEl)
      .setName("Contexto predeterminado")
      .addText((text) =>
        text.setValue(this.plugin.settings.defaultContext).onChange(async (value) => {
          this.plugin.settings.defaultContext = value.trim();
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName("Permitir dividir tareas largas")
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.allowSplitTasks).onChange(async (value) => {
          this.plugin.settings.allowSplitTasks = value;
          await this.plugin.saveSettings();
        })
      );

    containerEl.createEl("h3", { text: "Replanificacion" });

    new Setting(containerEl)
      .setName("Tarea programada no completada")
      .addDropdown((dropdown) => {
        const options: Record<MissedTaskMode, string> = {
          nothing: "No hacer nada",
          ask: "Preguntarme",
          auto: "Reprogramar automaticamente"
        };
        for (const [value, label] of Object.entries(options)) dropdown.addOption(value, label);
        dropdown.setValue(this.plugin.settings.missedTaskMode).onChange(async (value) => {
          this.plugin.settings.missedTaskMode = value as MissedTaskMode;
          await this.plugin.saveSettings();
        });
      });

    new Setting(containerEl)
      .setName("Mover eventos de Task Assistant")
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.rescheduleAssistantCreated).onChange(async (value) => {
          this.plugin.settings.rescheduleAssistantCreated = value;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName("Mover eventos manuales")
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.rescheduleManual).onChange(async (value) => {
          this.plugin.settings.rescheduleManual = value;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName("Mantener deadline original")
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.keepOriginalDeadline).onChange(async (value) => {
          this.plugin.settings.keepOriginalDeadline = value;
          await this.plugin.saveSettings();
        })
      );

    containerEl.createEl("h3", { text: "Google Calendar" });

    new Setting(containerEl)
      .setName("Estado")
      .setDesc(this.plugin.settings.googleConnected ? this.plugin.settings.googleAccount : "No conectado")
      .addButton((button) =>
        button.setButtonText("Conectar").onClick(() => {
          new Notice("Google Calendar OAuth necesita configurar Client ID. Cliente listo, conexion pendiente.");
        })
      )
      .addButton((button) =>
        button.setButtonText("Desconectar").onClick(async () => {
          this.plugin.settings.googleConnected = false;
          this.plugin.settings.googleAccount = "";
          await this.plugin.saveSettings();
          this.display();
        })
      );

    new Setting(containerEl)
      .setName("Calendario destino")
      .addText((text) =>
        text.setValue(this.plugin.settings.targetCalendarId).onChange(async (value) => {
          this.plugin.settings.targetCalendarId = value.trim();
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName("Sincronizar al iniciar")
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.syncOnStartup).onChange(async (value) => {
          this.plugin.settings.syncOnStartup = value;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName("Intervalo de sync")
      .setDesc("Minutos. 0 desactiva intervalo.")
      .addText((text) =>
        text.setValue(String(this.plugin.settings.syncIntervalMinutes)).onChange(async (value) => {
          const parsed = Number(value);
          if (Number.isFinite(parsed) && parsed >= 0) {
            this.plugin.settings.syncIntervalMinutes = Math.round(parsed);
            await this.plugin.saveSettings();
            this.plugin.resetSyncTimer();
          }
        })
      );
  }
}

function priorityLabel(priority: TaskPriority): string {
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
