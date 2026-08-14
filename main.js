/* Task Assistant for Obsidian */
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

// src/main.ts
var main_exports = {};
__export(main_exports, {
  default: () => TaskAssistantPlugin
});
module.exports = __toCommonJS(main_exports);
var import_obsidian13 = require("obsidian");

// src/settings/Settings.ts
var DEFAULT_SETTINGS = {
  openOnStartup: true,
  showCompleted: false,
  taskFolder: "Task Assistant/Tasks",
  defaultDuration: 30,
  defaultPriority: "normal",
  defaultSort: "duration_asc",
  planningWindows: {
    "0": { enabled: false, start: "08:00", end: "23:00" },
    "1": { enabled: true, start: "08:00", end: "23:00" },
    "2": { enabled: true, start: "08:00", end: "23:00" },
    "3": { enabled: true, start: "08:00", end: "23:00" },
    "4": { enabled: true, start: "08:00", end: "23:00" },
    "5": { enabled: true, start: "08:00", end: "22:00" },
    "6": { enabled: false, start: "08:00", end: "23:00" }
  },
  bufferMinutes: 10,
  maxDailyMinutes: 480,
  defaultContext: "",
  defaultEnergy: void 0,
  avoidWeekends: true,
  allowNightPlanning: false,
  allowSplitTasks: false,
  missedTaskMode: "ask",
  rescheduleAssistantCreated: true,
  rescheduleManual: false,
  keepOriginalDeadline: true,
  boostAfterReschedules: true,
  warnDeadlineRisk: true,
  googleConnected: false,
  googleAccount: "",
  targetCalendarId: "",
  blockingCalendarIds: [],
  syncOnStartup: false,
  syncOnFocus: true,
  syncIntervalMinutes: 5
};
var DAY_LABELS = {
  "0": "Domingo",
  "1": "Lunes",
  "2": "Martes",
  "3": "Miercoles",
  "4": "Jueves",
  "5": "Viernes",
  "6": "Sabado"
};
function normalizeSettings(raw) {
  var _a, _b;
  const defaults = cloneDefaultSettings();
  const loaded = raw != null ? raw : {};
  return {
    ...defaults,
    ...loaded,
    planningWindows: {
      ...defaults.planningWindows,
      ...(_a = loaded.planningWindows) != null ? _a : {}
    },
    blockingCalendarIds: (_b = loaded.blockingCalendarIds) != null ? _b : defaults.blockingCalendarIds
  };
}
function cloneDefaultSettings() {
  return JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
}

// src/settings/SettingsTab.ts
var import_obsidian = require("obsidian");

// src/utils/DurationParser.ts
var DURATION_PART = /(\d+(?:[.,]\d+)?)\s*(h|hr|hrs|hour|hours|hora|horas|m|min|mins|minute|minutes|minuto|minutos)\b/gi;
function parseDuration(input) {
  var _a;
  if (typeof input === "number" && Number.isFinite(input)) {
    return Math.max(0, Math.round(input));
  }
  const raw = String(input != null ? input : "").trim().toLowerCase();
  if (!raw) return null;
  if (/^\d+$/.test(raw)) {
    return Number(raw);
  }
  let total = 0;
  let matched = false;
  const compact = raw.replace(/\s+/g, " ");
  let match;
  DURATION_PART.lastIndex = 0;
  while ((match = DURATION_PART.exec(compact)) !== null) {
    matched = true;
    const amount = Number(match[1].replace(",", "."));
    const unit = match[2];
    if (unit.startsWith("h") || unit.startsWith("hora")) {
      total += amount * 60;
    } else {
      total += amount;
    }
  }
  if (!matched) {
    const joined = raw.replace(/\s+/g, "");
    const compactMatch = joined.match(/^(\d+)h(?:(\d+)m?)?$/);
    if (compactMatch) {
      return Number(compactMatch[1]) * 60 + Number((_a = compactMatch[2]) != null ? _a : 0);
    }
    return null;
  }
  return Math.max(0, Math.round(total));
}
function formatDuration(minutes) {
  const safe = Math.max(0, Math.round(minutes || 0));
  const hours = Math.floor(safe / 60);
  const mins = safe % 60;
  if (hours > 0 && mins > 0) return `${hours} h ${mins} min`;
  if (hours > 0) return `${hours} h`;
  return `${mins} min`;
}

// src/tasks/Task.ts
var TASK_STATUSES = [
  "pending",
  "scheduled",
  "completed",
  "cancelled",
  "blocked"
];
var TASK_PRIORITIES = [
  "low",
  "normal",
  "high",
  "critical"
];
var TASK_ENERGIES = [
  "low",
  "medium",
  "high"
];
function isOpenTask(task) {
  return task.status !== "completed" && task.status !== "cancelled";
}
function isScheduled(task) {
  return Boolean(task.scheduled_start && task.scheduled_end);
}
function normalizeStatus(value) {
  const raw = String(value != null ? value : "pending").trim().toLowerCase();
  if (raw === "pendiente") return "pending";
  if (raw === "programada" || raw === "programado") return "scheduled";
  if (raw === "completada" || raw === "completado" || raw === "done") return "completed";
  if (raw === "cancelada" || raw === "cancelado") return "cancelled";
  if (raw === "bloqueada" || raw === "bloqueado") return "blocked";
  return TASK_STATUSES.includes(raw) ? raw : "pending";
}
function normalizePriority(value) {
  const raw = String(value != null ? value : "normal").trim().toLowerCase();
  if (raw === "baja" || raw === "low") return "low";
  if (raw === "media" || raw === "normal" || raw === "medium") return "normal";
  if (raw === "alta" || raw === "high") return "high";
  if (raw === "critica" || raw === "critica" || raw === "critical" || raw === "urgent") return "critical";
  return "normal";
}
function normalizeEnergy(value) {
  const raw = String(value != null ? value : "").trim().toLowerCase();
  if (!raw) return void 0;
  if (raw === "baja" || raw === "low") return "low";
  if (raw === "media" || raw === "medium" || raw === "normal") return "medium";
  if (raw === "alta" || raw === "high") return "high";
  return void 0;
}
function priorityWeight(priority) {
  switch (priority) {
    case "critical":
      return 4;
    case "high":
      return 3;
    case "normal":
      return 2;
    case "low":
      return 1;
  }
}
function priorityLabel(priority) {
  switch (priority) {
    case "critical":
      return "Critica";
    case "high":
      return "Alta";
    case "normal":
      return "Normal";
    case "low":
      return "Baja";
  }
}
function statusLabel(status) {
  switch (status) {
    case "pending":
      return "Pendiente";
    case "scheduled":
      return "Programada";
    case "completed":
      return "Completada";
    case "cancelled":
      return "Cancelada";
    case "blocked":
      return "Bloqueada";
  }
}
function toArray(value) {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
      return trimmed.slice(1, -1).split(",").map((item) => item.trim().replace(/^["']|["']$/g, "")).filter(Boolean);
    }
    return trimmed.split(",").map((item) => item.trim()).filter(Boolean);
  }
  return [];
}
function normalizeDuration(value, fallback) {
  const parsed = parseDuration(value);
  return parsed && parsed > 0 ? parsed : fallback;
}

// src/settings/SettingsTab.ts
var TaskAssistantSettingTab = class extends import_obsidian.PluginSettingTab {
  constructor(plugin) {
    super(plugin.app, plugin);
    this.plugin = plugin;
  }
  display() {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.addClass("task-assistant-settings");
    containerEl.createEl("h2", { text: "Task Assistant" });
    new import_obsidian.Setting(containerEl).setName("Abrir al iniciar").setDesc("Abre el dashboard cuando Obsidian termina de cargar.").addToggle(
      (toggle) => toggle.setValue(this.plugin.settings.openOnStartup).onChange(async (value) => {
        this.plugin.settings.openOnStartup = value;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian.Setting(containerEl).setName("Mostrar completadas").setDesc("Incluye tareas completadas fuera del filtro Completadas.").addToggle(
      (toggle) => toggle.setValue(this.plugin.settings.showCompleted).onChange(async (value) => {
        this.plugin.settings.showCompleted = value;
        await this.plugin.saveSettings();
        await this.plugin.refreshViews();
      })
    );
    new import_obsidian.Setting(containerEl).setName("Carpeta de tareas").setDesc("Cada tarea vive como un archivo Markdown independiente.").addText(
      (text) => text.setValue(this.plugin.settings.taskFolder).onChange(async (value) => {
        this.plugin.settings.taskFolder = value.trim() || "Task Assistant/Tasks";
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian.Setting(containerEl).setName("Duracion predeterminada").setDesc("Minutos usados por Quick Capture si no se indica duracion.").addText(
      (text) => text.setValue(String(this.plugin.settings.defaultDuration)).onChange(async (value) => {
        const parsed = Number(value);
        if (Number.isFinite(parsed) && parsed > 0) {
          this.plugin.settings.defaultDuration = Math.round(parsed);
          await this.plugin.saveSettings();
        }
      })
    );
    new import_obsidian.Setting(containerEl).setName("Prioridad predeterminada").addDropdown((dropdown) => {
      for (const priority of TASK_PRIORITIES) dropdown.addOption(priority, priorityLabel2(priority));
      dropdown.setValue(this.plugin.settings.defaultPriority).onChange(async (value) => {
        this.plugin.settings.defaultPriority = value;
        await this.plugin.saveSettings();
      });
    });
    new import_obsidian.Setting(containerEl).setName("Orden predeterminado").addDropdown((dropdown) => {
      const options = {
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
        this.plugin.settings.defaultSort = value;
        await this.plugin.saveSettings();
        await this.plugin.refreshViews();
      });
    });
    containerEl.createEl("h3", { text: "Planificacion" });
    for (const day of Object.keys(DAY_LABELS)) {
      const window2 = this.plugin.settings.planningWindows[day];
      new import_obsidian.Setting(containerEl).setName(DAY_LABELS[day]).addToggle(
        (toggle) => toggle.setValue(window2.enabled).onChange(async (value) => {
          window2.enabled = value;
          await this.plugin.saveSettings();
        })
      ).addText(
        (text) => text.setPlaceholder("08:00").setValue(window2.start).onChange(async (value) => {
          window2.start = value.trim();
          await this.plugin.saveSettings();
        })
      ).addText(
        (text) => text.setPlaceholder("23:00").setValue(window2.end).onChange(async (value) => {
          window2.end = value.trim();
          await this.plugin.saveSettings();
        })
      );
    }
    new import_obsidian.Setting(containerEl).setName("Buffer entre eventos").setDesc("Minutos agregados antes y despues de bloques ocupados.").addText(
      (text) => text.setValue(String(this.plugin.settings.bufferMinutes)).onChange(async (value) => {
        const parsed = Number(value);
        if (Number.isFinite(parsed) && parsed >= 0) {
          this.plugin.settings.bufferMinutes = Math.round(parsed);
          await this.plugin.saveSettings();
        }
      })
    );
    new import_obsidian.Setting(containerEl).setName("Maximo diario").setDesc("Limite suave en minutos para propuestas automaticas.").addText(
      (text) => text.setValue(String(this.plugin.settings.maxDailyMinutes)).onChange(async (value) => {
        const parsed = Number(value);
        if (Number.isFinite(parsed) && parsed > 0) {
          this.plugin.settings.maxDailyMinutes = Math.round(parsed);
          await this.plugin.saveSettings();
        }
      })
    );
    new import_obsidian.Setting(containerEl).setName("Contexto predeterminado").addText(
      (text) => text.setValue(this.plugin.settings.defaultContext).onChange(async (value) => {
        this.plugin.settings.defaultContext = value.trim();
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian.Setting(containerEl).setName("Permitir dividir tareas largas").addToggle(
      (toggle) => toggle.setValue(this.plugin.settings.allowSplitTasks).onChange(async (value) => {
        this.plugin.settings.allowSplitTasks = value;
        await this.plugin.saveSettings();
      })
    );
    containerEl.createEl("h3", { text: "Replanificacion" });
    new import_obsidian.Setting(containerEl).setName("Tarea programada no completada").addDropdown((dropdown) => {
      const options = {
        nothing: "No hacer nada",
        ask: "Preguntarme",
        auto: "Reprogramar automaticamente"
      };
      for (const [value, label] of Object.entries(options)) dropdown.addOption(value, label);
      dropdown.setValue(this.plugin.settings.missedTaskMode).onChange(async (value) => {
        this.plugin.settings.missedTaskMode = value;
        await this.plugin.saveSettings();
      });
    });
    new import_obsidian.Setting(containerEl).setName("Mover eventos de Task Assistant").addToggle(
      (toggle) => toggle.setValue(this.plugin.settings.rescheduleAssistantCreated).onChange(async (value) => {
        this.plugin.settings.rescheduleAssistantCreated = value;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian.Setting(containerEl).setName("Mover eventos manuales").addToggle(
      (toggle) => toggle.setValue(this.plugin.settings.rescheduleManual).onChange(async (value) => {
        this.plugin.settings.rescheduleManual = value;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian.Setting(containerEl).setName("Mantener deadline original").addToggle(
      (toggle) => toggle.setValue(this.plugin.settings.keepOriginalDeadline).onChange(async (value) => {
        this.plugin.settings.keepOriginalDeadline = value;
        await this.plugin.saveSettings();
      })
    );
    containerEl.createEl("h3", { text: "Google Calendar" });
    new import_obsidian.Setting(containerEl).setName("Estado").setDesc(this.plugin.settings.googleConnected ? this.plugin.settings.googleAccount : "No conectado").addButton(
      (button) => button.setButtonText("Conectar").onClick(() => {
        new import_obsidian.Notice("Google Calendar OAuth necesita configurar Client ID. Cliente listo, conexion pendiente.");
      })
    ).addButton(
      (button) => button.setButtonText("Desconectar").onClick(async () => {
        this.plugin.settings.googleConnected = false;
        this.plugin.settings.googleAccount = "";
        await this.plugin.saveSettings();
        this.display();
      })
    );
    new import_obsidian.Setting(containerEl).setName("Calendario destino").addText(
      (text) => text.setValue(this.plugin.settings.targetCalendarId).onChange(async (value) => {
        this.plugin.settings.targetCalendarId = value.trim();
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian.Setting(containerEl).setName("Sincronizar al iniciar").addToggle(
      (toggle) => toggle.setValue(this.plugin.settings.syncOnStartup).onChange(async (value) => {
        this.plugin.settings.syncOnStartup = value;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian.Setting(containerEl).setName("Intervalo de sync").setDesc("Minutos. 0 desactiva intervalo.").addText(
      (text) => text.setValue(String(this.plugin.settings.syncIntervalMinutes)).onChange(async (value) => {
        const parsed = Number(value);
        if (Number.isFinite(parsed) && parsed >= 0) {
          this.plugin.settings.syncIntervalMinutes = Math.round(parsed);
          await this.plugin.saveSettings();
          this.plugin.resetSyncTimer();
        }
      })
    );
  }
};
function priorityLabel2(priority) {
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

// src/tasks/TaskRepository.ts
var import_obsidian2 = require("obsidian");

// src/utils/UUID.ts
function createUuid() {
  var _a;
  if ((_a = globalThis.crypto) == null ? void 0 : _a.randomUUID) {
    return globalThis.crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (char) => {
    const random = Math.floor(Math.random() * 16);
    const value = char === "x" ? random : random & 3 | 8;
    return value.toString(16);
  });
}

// src/utils/DateUtils.ts
var MINUTE_MS = 60 * 1e3;
var DAY_MS = 24 * 60 * MINUTE_MS;
function toLocalIso(date) {
  const offsetMinutes = -date.getTimezoneOffset();
  const sign = offsetMinutes >= 0 ? "+" : "-";
  const abs = Math.abs(offsetMinutes);
  const offsetHours = pad(Math.floor(abs / 60));
  const offsetMins = pad(abs % 60);
  return [
    date.getFullYear(),
    "-",
    pad(date.getMonth() + 1),
    "-",
    pad(date.getDate()),
    "T",
    pad(date.getHours()),
    ":",
    pad(date.getMinutes()),
    ":",
    pad(date.getSeconds()),
    sign,
    offsetHours,
    ":",
    offsetMins
  ].join("");
}
function nowIso() {
  return toLocalIso(/* @__PURE__ */ new Date());
}
function addMinutes(date, minutes) {
  return new Date(date.getTime() + minutes * MINUTE_MS);
}
function minutesBetween(start, end) {
  return Math.max(0, Math.round((end.getTime() - start.getTime()) / MINUTE_MS));
}
function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);
}
function endOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);
}
function isSameDay(left, right) {
  return left.getFullYear() === right.getFullYear() && left.getMonth() === right.getMonth() && left.getDate() === right.getDate();
}
function parseDate(value) {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}
function formatDateTime(value) {
  const date = parseDate(value);
  if (!date) return "-";
  return date.toLocaleString([], {
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  });
}
function formatDate(value) {
  const date = parseDate(value);
  if (!date) return "-";
  return date.toLocaleDateString([], {
    weekday: "short",
    day: "2-digit",
    month: "2-digit"
  });
}
function toInputDate(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
function toInputTime(date) {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
function combineDateAndTime(dateValue, timeValue) {
  if (!dateValue || !timeValue) return null;
  const [year, month, day] = dateValue.split("-").map(Number);
  const [hour, minute] = timeValue.split(":").map(Number);
  const date = new Date(year, month - 1, day, hour, minute, 0, 0);
  return Number.isNaN(date.getTime()) ? null : date;
}
function clampDate(date, min, max) {
  if (date.getTime() < min.getTime()) return min;
  if (date.getTime() > max.getTime()) return max;
  return date;
}
function dateInputToIso(dateValue, timeValue) {
  const date = combineDateAndTime(dateValue, timeValue);
  return date ? toLocalIso(date) : void 0;
}
function pad(value) {
  return String(value).padStart(2, "0");
}

// src/tasks/TaskSerializer.ts
function serializeTask(task) {
  const lines = ["---"];
  writeScalar(lines, "task_assistant", true);
  writeScalar(lines, "id", task.id);
  writeScalar(lines, "title", task.title);
  writeScalar(lines, "duration", task.duration);
  writeScalar(lines, "status", task.status);
  writeScalar(lines, "priority", task.priority);
  writeOptional(lines, "deadline", task.deadline);
  writeOptional(lines, "project", task.project);
  writeOptional(lines, "category", task.category);
  writeArray(lines, "tags", task.tags);
  writeOptional(lines, "energy", task.energy);
  writeOptional(lines, "context", task.context);
  writeArray(lines, "dependencies", task.dependencies);
  writeOptional(lines, "scheduled_start", task.scheduled_start);
  writeOptional(lines, "scheduled_end", task.scheduled_end);
  writeOptional(lines, "schedule_source", task.schedule_source);
  writeScalar(lines, "schedule_missed", task.schedule_missed);
  writeScalar(lines, "reschedule_count", task.reschedule_count);
  writeOptional(lines, "google_calendar_id", task.google_calendar_id);
  writeOptional(lines, "google_event_id", task.google_event_id);
  writeScalar(lines, "created_at", task.created_at);
  writeScalar(lines, "updated_at", task.updated_at);
  writeOptional(lines, "completed_at", task.completed_at);
  writeOptional(lines, "source_note", task.source_note);
  lines.push("---", "", `# ${task.title}`, "");
  if (task.description.trim()) {
    lines.push(task.description.trim(), "");
  }
  return lines.join("\n");
}
function parseTaskMarkdown(content, path, defaultDuration) {
  var _a, _b, _c, _d, _e, _f, _g;
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match) return null;
  const frontmatter = parseFrontmatter(match[1]);
  if (frontmatter.task_assistant !== true && frontmatter.task_assistant !== "true") {
    return null;
  }
  const body = content.slice(match[0].length);
  const cleanBody = body.replace(/^# .*(?:\r?\n)+/, "").trim();
  const createdAt = (_a = stringOrUndefined(frontmatter.created_at)) != null ? _a : nowIso();
  const updatedAt = (_b = stringOrUndefined(frontmatter.updated_at)) != null ? _b : createdAt;
  const title = (_e = (_d = stringOrUndefined(frontmatter.title)) != null ? _d : (_c = path.split("/").pop()) == null ? void 0 : _c.replace(/\.md$/i, "")) != null ? _e : "Untitled task";
  return {
    id: (_f = stringOrUndefined(frontmatter.id)) != null ? _f : createUuid(),
    title,
    duration: normalizeDuration(frontmatter.duration, defaultDuration),
    status: normalizeStatus(frontmatter.status),
    priority: normalizePriority(frontmatter.priority),
    description: (_g = stringOrUndefined(frontmatter.description)) != null ? _g : cleanBody,
    deadline: stringOrUndefined(frontmatter.deadline),
    project: stringOrUndefined(frontmatter.project),
    category: stringOrUndefined(frontmatter.category),
    tags: toArray(frontmatter.tags),
    energy: normalizeEnergy(frontmatter.energy),
    context: stringOrUndefined(frontmatter.context),
    dependencies: toArray(frontmatter.dependencies),
    scheduled_start: stringOrUndefined(frontmatter.scheduled_start),
    scheduled_end: stringOrUndefined(frontmatter.scheduled_end),
    google_calendar_id: stringOrUndefined(frontmatter.google_calendar_id),
    google_event_id: stringOrUndefined(frontmatter.google_event_id),
    schedule_source: normalizeScheduleSource(frontmatter.schedule_source),
    schedule_missed: Boolean(frontmatter.schedule_missed),
    reschedule_count: numberOrDefault(frontmatter.reschedule_count, 0),
    created_at: createdAt,
    updated_at: updatedAt,
    completed_at: stringOrUndefined(frontmatter.completed_at),
    source_note: stringOrUndefined(frontmatter.source_note),
    source_path: path
  };
}
function parseFrontmatter(source) {
  const result = {};
  const lines = source.split(/\r?\n/);
  let currentArrayKey = null;
  for (const line of lines) {
    if (!line.trim()) continue;
    const arrayItem = line.match(/^\s*-\s+(.*)$/);
    if (arrayItem && currentArrayKey) {
      const arr = result[currentArrayKey];
      if (Array.isArray(arr)) arr.push(parseScalar(arrayItem[1]));
      continue;
    }
    const keyValue = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!keyValue) continue;
    const [, key, rawValue] = keyValue;
    if (rawValue.trim() === "") {
      result[key] = [];
      currentArrayKey = key;
    } else {
      result[key] = parseScalar(rawValue.trim());
      currentArrayKey = null;
    }
  }
  return result;
}
function parseScalar(value) {
  const trimmed = value.trim();
  if (trimmed === "true") return true;
  if (trimmed === "false") return false;
  if (trimmed === "null") return void 0;
  if (/^-?\d+(?:\.\d+)?$/.test(trimmed)) return Number(trimmed);
  if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
    const inner = trimmed.slice(1, -1).trim();
    if (!inner) return [];
    return inner.split(",").map((part) => stripQuotes(part.trim()));
  }
  return stripQuotes(trimmed);
}
function stripQuotes(value) {
  if (value.startsWith('"') && value.endsWith('"') || value.startsWith("'") && value.endsWith("'")) {
    return value.slice(1, -1).replace(/\\"/g, '"').replace(/\\\\/g, "\\");
  }
  return value;
}
function writeScalar(lines, key, value) {
  lines.push(`${key}: ${formatScalar(value)}`);
}
function writeOptional(lines, key, value) {
  if (value !== void 0 && value !== "") {
    writeScalar(lines, key, value);
  }
}
function writeArray(lines, key, values) {
  if (!values.length) {
    lines.push(`${key}: []`);
    return;
  }
  lines.push(`${key}:`);
  for (const value of values) {
    lines.push(`  - ${formatScalar(value)}`);
  }
}
function formatScalar(value) {
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return `"${value.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}
function stringOrUndefined(value) {
  if (typeof value !== "string") return void 0;
  const trimmed = value.trim();
  return trimmed ? trimmed : void 0;
}
function numberOrDefault(value, fallback) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}
function normalizeScheduleSource(value) {
  const raw = String(value != null ? value : "").trim();
  return raw === "manual" || raw === "assistant" ? raw : void 0;
}

// src/tasks/TaskRepository.ts
var TaskRepository = class {
  constructor(app, getSettings) {
    this.app = app;
    this.getSettings = getSettings;
  }
  async loadTasks() {
    const settings = this.getSettings();
    const folder = this.taskFolder();
    const files = this.app.vault.getMarkdownFiles().filter((file) => file.path.startsWith(`${folder}/`));
    const tasks = [];
    for (const file of files) {
      const content = await this.app.vault.read(file);
      const task = parseTaskMarkdown(content, file.path, settings.defaultDuration);
      if (task) tasks.push(task);
    }
    return tasks;
  }
  async createTask(input) {
    var _a, _b, _c, _d, _e, _f, _g, _h;
    await this.ensureTaskFolder();
    const settings = this.getSettings();
    const now = nowIso();
    const id = createUuid();
    const path = `${this.taskFolder()}/${id}.md`;
    const task = {
      id,
      title: input.title.trim(),
      duration: normalizeDuration(input.duration, settings.defaultDuration),
      status: input.scheduled_start && input.scheduled_end ? "scheduled" : "pending",
      priority: normalizePriority((_a = input.priority) != null ? _a : settings.defaultPriority),
      description: (_c = (_b = input.description) == null ? void 0 : _b.trim()) != null ? _c : "",
      deadline: input.deadline,
      project: ((_d = input.project) == null ? void 0 : _d.trim()) || void 0,
      category: ((_e = input.category) == null ? void 0 : _e.trim()) || void 0,
      tags: (_f = input.tags) != null ? _f : [],
      energy: normalizeEnergy(input.energy),
      context: ((_g = input.context) == null ? void 0 : _g.trim()) || void 0,
      dependencies: (_h = input.dependencies) != null ? _h : [],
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
  async updateTask(task) {
    const existing = await this.getTaskFile(task);
    const updated = {
      ...task,
      updated_at: nowIso(),
      source_path: existing.path
    };
    await this.app.vault.modify(existing, serializeTask(updated));
    return updated;
  }
  async deleteTask(task) {
    const file = await this.getTaskFile(task);
    await this.app.vault.delete(file);
  }
  async ensureTaskFolder() {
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
  taskFolder() {
    return (0, import_obsidian2.normalizePath)(this.getSettings().taskFolder || "Task Assistant/Tasks").replace(/\/$/, "");
  }
  isTaskPath(path) {
    const folder = this.taskFolder();
    return (0, import_obsidian2.normalizePath)(path).startsWith(`${folder}/`);
  }
  async getTaskFile(task) {
    var _a;
    const path = (_a = task.source_path) != null ? _a : `${this.taskFolder()}/${task.id}.md`;
    const abstractFile = this.app.vault.getAbstractFileByPath(path);
    if (abstractFile instanceof import_obsidian2.TFile) return abstractFile;
    if (abstractFile instanceof import_obsidian2.TFolder) {
      throw new Error(`Task path is folder: ${path}`);
    }
    throw new Error(`Task file not found: ${path}`);
  }
};

// src/tasks/TaskService.ts
var import_obsidian3 = require("obsidian");

// src/tasks/TaskParser.ts
function parseQuickTask(input, defaultDuration) {
  var _a, _b;
  const parts = input.split("/").map((part) => part.trim()).filter(Boolean);
  const title = (_a = parts.shift()) != null ? _a : "";
  const result = {
    title,
    duration: defaultDuration
  };
  for (const part of parts) {
    const duration = parseDuration(part);
    if (duration !== null && duration > 0) {
      result.duration = duration;
      continue;
    }
    const priority = normalizePriority(part);
    if (priority !== "normal" || part.toLowerCase().includes("normal")) {
      result.priority = priority;
      continue;
    }
    if (part.startsWith("#")) {
      result.tags = [...(_b = result.tags) != null ? _b : [], part.slice(1)];
      continue;
    }
    if (part.startsWith("@")) {
      result.context = part.slice(1);
      continue;
    }
    if (!result.project) {
      result.project = part;
    }
  }
  return result;
}

// src/tasks/TaskService.ts
var TaskService = class {
  constructor(repository, getSettings) {
    this.repository = repository;
    this.getSettings = getSettings;
    __publicField(this, "tasks", []);
  }
  async refresh() {
    this.tasks = await this.repository.loadTasks();
    this.sortTasks(this.tasks);
    return this.tasks;
  }
  getAll() {
    return [...this.tasks];
  }
  async create(input) {
    if (!input.title.trim()) {
      throw new Error("Task title is required.");
    }
    const task = await this.repository.createTask(input);
    this.tasks.push(task);
    this.sortTasks(this.tasks);
    return task;
  }
  async createFromQuickCapture(input) {
    const parsed = parseQuickTask(input, this.getSettings().defaultDuration);
    return this.create(parsed);
  }
  async update(task) {
    const updated = await this.repository.updateTask(task);
    this.tasks = this.tasks.map((item) => item.id === updated.id ? updated : item);
    this.sortTasks(this.tasks);
    return updated;
  }
  async complete(task) {
    return this.update({
      ...task,
      status: "completed",
      completed_at: nowIso()
    });
  }
  async reopen(task) {
    return this.update({
      ...task,
      status: isScheduled(task) ? "scheduled" : "pending",
      completed_at: void 0
    });
  }
  async delete(task) {
    await this.repository.deleteTask(task);
    this.tasks = this.tasks.filter((item) => item.id !== task.id);
  }
  async duplicate(task) {
    return this.create({
      ...task,
      title: `${task.title} copia`,
      status: void 0,
      scheduled_start: void 0,
      scheduled_end: void 0,
      google_calendar_id: void 0,
      google_event_id: void 0,
      completed_at: void 0
    });
  }
  stats() {
    const now = /* @__PURE__ */ new Date();
    const openTasks = this.tasks.filter(isOpenTask);
    const completedToday = this.tasks.filter((task) => {
      const completed = parseDate(task.completed_at);
      return task.status === "completed" && completed && isSameDay(completed, now);
    });
    return {
      pending: openTasks.length,
      pendingMinutes: openTasks.reduce((sum, task) => sum + task.duration, 0),
      scheduledToday: openTasks.filter((task) => {
        const start = parseDate(task.scheduled_start);
        return start && isSameDay(start, now);
      }).length,
      unscheduled: openTasks.filter((task) => !isScheduled(task)).length,
      overdue: openTasks.filter((task) => {
        const deadline = parseDate(task.deadline);
        return deadline ? deadline.getTime() < now.getTime() : false;
      }).length,
      completedToday: completedToday.length,
      rescheduled: openTasks.filter((task) => task.reschedule_count > 0 || task.schedule_missed).length
    };
  }
  filtered(filter, query) {
    const now = /* @__PURE__ */ new Date();
    const normalizedQuery = query.trim().toLowerCase();
    let result = this.tasks.filter((task) => {
      if (this.getSettings().showCompleted) return true;
      return task.status !== "completed";
    });
    switch (filter) {
      case "today":
        result = result.filter((task) => {
          const start = parseDate(task.scheduled_start);
          const deadline = parseDate(task.deadline);
          return start && isSameDay(start, now) || deadline && (isSameDay(deadline, now) || deadline.getTime() < now.getTime()) || task.schedule_missed;
        });
        break;
      case "quick":
        result = result.filter((task) => isOpenTask(task));
        result.sort((a, b) => a.duration - b.duration);
        break;
      case "unscheduled":
        result = result.filter((task) => isOpenTask(task) && !isScheduled(task));
        break;
      case "overdue":
        result = result.filter((task) => {
          const deadline = parseDate(task.deadline);
          return isOpenTask(task) && deadline !== null && deadline.getTime() < now.getTime();
        });
        break;
      case "scheduled":
        result = result.filter((task) => isOpenTask(task) && isScheduled(task));
        break;
      case "completed":
        result = result.filter((task) => task.status === "completed");
        break;
      case "rescheduled":
        result = result.filter((task) => isOpenTask(task) && (task.reschedule_count > 0 || task.schedule_missed));
        break;
      case "all":
        break;
    }
    if (normalizedQuery) {
      result = result.filter((task) => searchableText(task).includes(normalizedQuery));
    }
    this.sortTasks(result);
    if (filter === "quick") result.sort((a, b) => a.duration - b.duration);
    return result;
  }
  actionableTasks() {
    const completedIds = new Set(
      this.tasks.filter((task) => task.status === "completed").map((task) => task.id)
    );
    return this.tasks.filter((task) => {
      if (!isOpenTask(task) || task.status === "blocked") return false;
      return task.dependencies.every((dependency) => completedIds.has(dependency));
    });
  }
  sortTasks(tasks) {
    const sort = this.getSettings().defaultSort;
    tasks.sort((a, b) => {
      var _a, _b;
      switch (sort) {
        case "duration_desc":
          return b.duration - a.duration;
        case "priority":
          return priorityWeight(b.priority) - priorityWeight(a.priority);
        case "deadline":
          return compareDate(a.deadline, b.deadline);
        case "created":
          return compareDate(a.created_at, b.created_at);
        case "scheduled":
          return compareDate(a.scheduled_start, b.scheduled_start);
        case "project":
          return ((_a = a.project) != null ? _a : "").localeCompare((_b = b.project) != null ? _b : "");
        case "status":
          return a.status.localeCompare(b.status);
        case "duration_asc":
        default:
          return a.duration - b.duration;
      }
    });
  }
};
function compareDate(left, right) {
  const leftDate = parseDate(left);
  const rightDate = parseDate(right);
  if (!leftDate && !rightDate) return 0;
  if (!leftDate) return 1;
  if (!rightDate) return -1;
  return leftDate.getTime() - rightDate.getTime();
}
function searchableText(task) {
  return [
    task.title,
    task.description,
    task.project,
    task.category,
    task.context,
    task.tags.join(" ")
  ].filter(Boolean).join(" ").toLowerCase();
}
function notifyError(error) {
  const message = error instanceof Error ? error.message : String(error);
  new import_obsidian3.Notice(message);
}

// src/planner/AvailabilityCalculator.ts
var AvailabilityCalculator = class {
  static getPlanningWindows(settings, start, end) {
    const windows = [];
    let cursor = startOfDay(start);
    while (cursor.getTime() <= end.getTime()) {
      const day = cursor.getDay();
      const daySettings = settings.planningWindows[String(day)];
      if (daySettings == null ? void 0 : daySettings.enabled) {
        const dayStart = timeOnDate(cursor, daySettings.start);
        const dayEnd = timeOnDate(cursor, daySettings.end);
        if (dayStart && dayEnd && dayEnd.getTime() > dayStart.getTime()) {
          const windowStart = clampDate(dayStart, start, end);
          const windowEnd = clampDate(dayEnd, start, end);
          if (windowEnd.getTime() > windowStart.getTime()) {
            windows.push({ start: windowStart, end: windowEnd });
          }
        }
      }
      cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 1, 0, 0, 0, 0);
    }
    return windows;
  }
  static subtractBusy(windows, busyBlocks, bufferMinutes) {
    const busy = busyBlocks.map((block) => ({
      start: addMinutes(block.start, -bufferMinutes),
      end: addMinutes(block.end, bufferMinutes)
    })).sort((a, b) => a.start.getTime() - b.start.getTime());
    const free = [];
    for (const window2 of windows) {
      let segments = [{ ...window2 }];
      for (const block of busy) {
        segments = segments.flatMap((segment) => subtractOne(segment, block));
      }
      free.push(...segments.filter((segment) => minutesBetween(segment.start, segment.end) > 0));
    }
    return free.sort((a, b) => a.start.getTime() - b.start.getTime());
  }
  static freeWindows(settings, start, end, busyBlocks) {
    return this.subtractBusy(
      this.getPlanningWindows(settings, start, end),
      busyBlocks,
      settings.bufferMinutes
    );
  }
};
function subtractOne(window2, busy) {
  if (busy.end.getTime() <= window2.start.getTime() || busy.start.getTime() >= window2.end.getTime()) {
    return [window2];
  }
  const result = [];
  if (busy.start.getTime() > window2.start.getTime()) {
    result.push({ start: window2.start, end: minDate(busy.start, window2.end) });
  }
  if (busy.end.getTime() < window2.end.getTime()) {
    result.push({ start: maxDate(busy.end, window2.start), end: window2.end });
  }
  return result;
}
function timeOnDate(day, value) {
  const match = value.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, minute, 0, 0);
}
function minDate(left, right) {
  return left.getTime() < right.getTime() ? left : right;
}
function maxDate(left, right) {
  return left.getTime() > right.getTime() ? left : right;
}

// src/planner/SchedulingAlgorithm.ts
var SchedulingAlgorithm = class {
  static buildProposal(tasks, freeWindows, settings) {
    const scheduled = [];
    const unscheduled = [];
    const windows = freeWindows.map((window2) => ({ ...window2 }));
    let usedToday = 0;
    for (const task of sortForPlanning(tasks, settings)) {
      if (settings.maxDailyMinutes > 0 && usedToday + task.duration > settings.maxDailyMinutes) {
        unscheduled.push({ task, reason: "Supera maximo diario configurado." });
        continue;
      }
      const placement = findPlacement(task, windows);
      if (!placement) {
        unscheduled.push({ task, reason: missingReason(task, windows) });
        continue;
      }
      const { index, start, end } = placement;
      scheduled.push({ task, start, end });
      usedToday += task.duration;
      windows[index].start = end;
      if (windows[index].start.getTime() >= windows[index].end.getTime()) {
        windows.splice(index, 1);
      }
    }
    return {
      scheduled,
      unscheduled,
      freeMinutes: freeWindows.reduce((sum, window2) => sum + minutesBetween(window2.start, window2.end), 0)
    };
  }
  static applyProposal(task, proposal) {
    return {
      ...task,
      status: "scheduled",
      scheduled_start: toLocalIso(proposal.start),
      scheduled_end: toLocalIso(proposal.end),
      schedule_source: "assistant",
      schedule_missed: false
    };
  }
};
function sortForPlanning(tasks, settings) {
  return [...tasks].sort((a, b) => scoreTask(b, settings) - scoreTask(a, settings));
}
function scoreTask(task, settings) {
  const priority = priorityWeight(task.priority) * 1e3;
  const deadline = parseDate(task.deadline);
  const deadlineScore = deadline ? Math.max(0, 1e3 - Math.floor((deadline.getTime() - Date.now()) / (60 * 60 * 1e3))) : 0;
  const reschedule = settings.boostAfterReschedules ? task.reschedule_count * 120 : 0;
  const missed = task.schedule_missed ? 150 : 0;
  const quickWin = Math.max(0, 120 - task.duration);
  return priority + deadlineScore + reschedule + missed + quickWin;
}
function findPlacement(task, windows) {
  const deadline = parseDate(task.deadline);
  for (let index = 0; index < windows.length; index++) {
    const window2 = windows[index];
    const start = window2.start;
    const end = addMinutes(start, task.duration);
    if (end.getTime() > window2.end.getTime()) continue;
    if (deadline && end.getTime() > deadline.getTime()) continue;
    return { index, start, end };
  }
  return null;
}
function missingReason(task, windows) {
  const biggest = windows.reduce((max, window2) => Math.max(max, minutesBetween(window2.start, window2.end)), 0);
  const deadline = parseDate(task.deadline);
  if (deadline && deadline.getTime() < Date.now()) return "Deadline vencido.";
  if (biggest < task.duration) return `No hay bloque libre de ${task.duration} min.`;
  if (deadline) return "No entra antes del deadline.";
  return "Sin ventana disponible.";
}

// src/planner/Planner.ts
var Planner = class {
  constructor(getSettings) {
    this.getSettings = getSettings;
  }
  propose(tasks, start, end, extraBusy = []) {
    const settings = this.getSettings();
    const busy = [...this.busyFromTasks(tasks), ...extraBusy];
    const free = AvailabilityCalculator.freeWindows(settings, start, end, busy);
    const candidates = tasks.filter((task) => {
      if (!isOpenTask(task) || task.status === "blocked") return false;
      if (isScheduled(task) && !task.schedule_missed) return false;
      return true;
    });
    return SchedulingAlgorithm.buildProposal(candidates, free, settings);
  }
  busyFromTasks(tasks) {
    return tasks.filter((task) => isOpenTask(task) && isScheduled(task) && !task.schedule_missed).map((task) => {
      const start = parseDate(task.scheduled_start);
      const end = parseDate(task.scheduled_end);
      if (!start || !end) return null;
      return { start, end, label: task.title };
    }).filter((block) => block !== null);
  }
};

// src/planner/ReschedulingService.ts
var import_obsidian4 = require("obsidian");
var ReschedulingService = class {
  constructor(taskService, planner, getSettings) {
    this.taskService = taskService;
    this.planner = planner;
    this.getSettings = getSettings;
  }
  async markAndMaybeReschedule() {
    const settings = this.getSettings();
    const now = /* @__PURE__ */ new Date();
    const all = this.taskService.getAll();
    const missed = all.filter((task) => {
      const end = parseDate(task.scheduled_end);
      if (!isOpenTask(task) || !isScheduled(task) || !end) return false;
      if (end.getTime() >= now.getTime()) return false;
      if (task.schedule_missed) return false;
      if (task.schedule_source === "manual" && !settings.rescheduleManual) return false;
      if (task.schedule_source === "assistant" && !settings.rescheduleAssistantCreated) return false;
      return true;
    });
    const marked = [];
    for (const task of missed) {
      marked.push(
        await this.taskService.update({
          ...task,
          status: "pending",
          schedule_missed: true,
          reschedule_count: task.reschedule_count + 1,
          scheduled_start: void 0,
          scheduled_end: void 0,
          google_event_id: void 0,
          google_calendar_id: void 0,
          updated_at: nowIso()
        })
      );
    }
    if (settings.missedTaskMode !== "auto" || marked.length === 0) {
      if (marked.length > 0) new import_obsidian4.Notice(`${marked.length} tareas incumplidas marcadas.`);
      return { missed: marked, rescheduled: [] };
    }
    await this.taskService.refresh();
    const proposal = this.planner.propose(this.taskService.getAll(), now, endOfDay(now));
    const rescheduled = [];
    for (const item of proposal.scheduled) {
      if (!marked.some((task) => task.id === item.task.id)) continue;
      rescheduled.push(
        await this.taskService.update(SchedulingAlgorithm.applyProposal(item.task, item))
      );
    }
    if (rescheduled.length > 0) new import_obsidian4.Notice(`${rescheduled.length} tareas reprogramadas.`);
    return { missed: marked, rescheduled };
  }
};

// src/calendar/CalendarSync.ts
var import_obsidian5 = require("obsidian");
var CalendarSync = class {
  constructor(client) {
    this.client = client;
  }
  async syncNow() {
    const changes = await this.client.syncChanges();
    if (changes.length === 0) {
      new import_obsidian5.Notice("Google Calendar: sin cambios.");
    } else {
      new import_obsidian5.Notice(`Google Calendar: ${changes.length} cambios recibidos.`);
    }
  }
};

// src/calendar/GoogleCalendarClient.ts
var OfflineGoogleCalendarClient = class {
  async connect() {
    throw new Error("Google Calendar OAuth no configurado.");
  }
  async disconnect() {
    return;
  }
  async listCalendars() {
    return [];
  }
  async getFreeBusy() {
    return [];
  }
  async createEvent() {
    throw new Error("Google Calendar no conectado.");
  }
  async updateEvent() {
    throw new Error("Google Calendar no conectado.");
  }
  async deleteEvent() {
    throw new Error("Google Calendar no conectado.");
  }
  async findEventForTask() {
    return null;
  }
  async syncChanges() {
    return [];
  }
};

// src/modals/NewTaskModal.ts
var import_obsidian6 = require("obsidian");
var NewTaskModal = class extends import_obsidian6.Modal {
  constructor(plugin, defaults = {}) {
    super(plugin.app);
    this.plugin = plugin;
    this.defaults = defaults;
  }
  onOpen() {
    var _a, _b, _c;
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("task-assistant-modal");
    contentEl.createEl("h2", { text: "Nueva tarea" });
    let title = (_a = this.defaults.title) != null ? _a : "";
    let description = (_b = this.defaults.description) != null ? _b : "";
    let duration = String(this.plugin.settings.defaultDuration);
    let priority = this.plugin.settings.defaultPriority;
    let deadlineDate = "";
    let deadlineTime = "";
    let project = "";
    let category = "";
    let tags = "";
    let energy = (_c = this.plugin.settings.defaultEnergy) != null ? _c : "";
    let context = this.plugin.settings.defaultContext;
    let dependencies = "";
    new import_obsidian6.Setting(contentEl).setName("Nombre").addText((text) => {
      text.setValue(title).onChange((value) => title = value);
      text.inputEl.focus();
    });
    new import_obsidian6.Setting(contentEl).setName("Descripcion").addTextArea(
      (text) => text.setValue(description).onChange((value) => description = value)
    );
    new import_obsidian6.Setting(contentEl).setName("Duracion").setDesc("Ej: 30m, 1h, 1h 15m.").addText((text) => text.setValue(duration).onChange((value) => duration = value));
    new import_obsidian6.Setting(contentEl).setName("Prioridad").addDropdown((dropdown) => {
      for (const item of TASK_PRIORITIES) dropdown.addOption(item, labelPriority(item));
      dropdown.setValue(priority).onChange((value) => priority = value);
    });
    new import_obsidian6.Setting(contentEl).setName("Deadline").addText((text) => {
      text.inputEl.type = "date";
      text.onChange((value) => deadlineDate = value);
    }).addText((text) => {
      text.inputEl.type = "time";
      text.onChange((value) => deadlineTime = value);
    });
    new import_obsidian6.Setting(contentEl).setName("Proyecto").addText((text) => text.setValue(project).onChange((value) => project = value));
    new import_obsidian6.Setting(contentEl).setName("Categoria").addText((text) => text.setValue(category).onChange((value) => category = value));
    new import_obsidian6.Setting(contentEl).setName("Tags").setDesc("Separados por coma.").addText((text) => text.setValue(tags).onChange((value) => tags = value));
    new import_obsidian6.Setting(contentEl).setName("Energia").addDropdown((dropdown) => {
      dropdown.addOption("", "Sin filtro");
      for (const item of TASK_ENERGIES) dropdown.addOption(item, labelEnergy(item));
      dropdown.setValue(energy).onChange((value) => energy = value);
    });
    new import_obsidian6.Setting(contentEl).setName("Contexto").addText((text) => text.setValue(context).onChange((value) => context = value));
    new import_obsidian6.Setting(contentEl).setName("Dependencias").setDesc("IDs separados por coma.").addText((text) => text.setValue(dependencies).onChange((value) => dependencies = value));
    new import_obsidian6.Setting(contentEl).addButton(
      (button) => button.setButtonText("Crear").setCta().onClick(async () => {
        const parsedDuration = parseDuration(duration);
        if (!title.trim()) {
          new import_obsidian6.Notice("Nombre requerido.");
          return;
        }
        if (!parsedDuration) {
          new import_obsidian6.Notice("Duracion invalida.");
          return;
        }
        const deadline = deadlineDate && deadlineTime ? dateInputToIso(deadlineDate, deadlineTime) : void 0;
        await this.plugin.taskService.create({
          title,
          description,
          duration: parsedDuration,
          priority,
          deadline,
          project,
          category,
          tags: splitList(tags),
          energy: energy || void 0,
          context,
          dependencies: splitList(dependencies),
          source_note: this.defaults.source_note
        });
        await this.plugin.refreshViews();
        this.close();
      })
    ).addButton((button) => button.setButtonText("Cancelar").onClick(() => this.close()));
  }
};
function splitList(value) {
  return value.split(",").map((item) => item.trim()).filter(Boolean);
}
function labelPriority(priority) {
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
function labelEnergy(energy) {
  switch (energy) {
    case "low":
      return "Baja";
    case "medium":
      return "Media";
    case "high":
      return "Alta";
  }
}

// src/modals/TimeAvailableModal.ts
var import_obsidian7 = require("obsidian");

// src/planner/TimeCombinationSolver.ts
var TimeCombinationSolver = class {
  static solve(tasks, options) {
    const candidates = tasks.filter((task) => task.duration <= options.minutes).filter((task) => energyFits(task.energy, options.energy)).filter((task) => contextFits(task.context, options.context)).sort((a, b) => a.duration - b.duration);
    const combination = bestCombination(candidates, options.minutes);
    return {
      singleTasks: candidates,
      combination,
      totalMinutes: combination.reduce((sum, task) => sum + task.duration, 0)
    };
  }
};
function bestCombination(tasks, capacity) {
  const dp = Array.from({ length: capacity + 1 }, () => ({
    score: 0,
    tasks: []
  }));
  for (const task of tasks) {
    for (let minutes = capacity; minutes >= task.duration; minutes--) {
      const previous = dp[minutes - task.duration];
      const score = previous.score + task.duration * 10 + priorityWeight(task.priority);
      if (score > dp[minutes].score) {
        dp[minutes] = {
          score,
          tasks: [...previous.tasks, task]
        };
      }
    }
  }
  return dp.reduce((best, current) => current.score > best.score ? current : best).tasks;
}
function energyFits(taskEnergy, available) {
  if (!available || !taskEnergy) return true;
  const order = { low: 1, medium: 2, high: 3 };
  return order[taskEnergy] <= order[available];
}
function contextFits(taskContext, available) {
  if (!available || !taskContext) return true;
  return taskContext.trim().toLowerCase() === available.trim().toLowerCase();
}

// src/modals/TimeAvailableModal.ts
var TimeAvailableModal = class extends import_obsidian7.Modal {
  constructor(plugin) {
    super(plugin.app);
    this.plugin = plugin;
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("task-assistant-modal");
    contentEl.createEl("h2", { text: "Tengo X minutos" });
    let minutes = String(this.plugin.settings.defaultDuration);
    let energy = "";
    let context = "";
    const resultEl = contentEl.createDiv("task-assistant-time-result");
    new import_obsidian7.Setting(contentEl).setName("Minutos").addText((text) => {
      text.inputEl.type = "number";
      text.setValue(minutes).onChange((value) => minutes = value);
    });
    new import_obsidian7.Setting(contentEl).setName("Energia").addDropdown((dropdown) => {
      dropdown.addOption("", "Cualquiera");
      for (const item of TASK_ENERGIES) dropdown.addOption(item, item);
      dropdown.setValue(energy).onChange((value) => energy = value);
    });
    new import_obsidian7.Setting(contentEl).setName("Contexto").addText((text) => text.setValue(context).onChange((value) => context = value));
    new import_obsidian7.Setting(contentEl).addButton(
      (button) => button.setButtonText("Buscar tareas").setCta().onClick(async () => {
        await this.plugin.taskService.refresh();
        const parsed = Number(minutes);
        resultEl.empty();
        if (!Number.isFinite(parsed) || parsed <= 0) {
          resultEl.createEl("p", { text: "Minutos invalidos." });
          return;
        }
        const result = TimeCombinationSolver.solve(this.plugin.taskService.actionableTasks(), {
          minutes: Math.round(parsed),
          energy: energy || void 0,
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
    ).addButton((button) => button.setButtonText("Cerrar").onClick(() => this.close()));
  }
};

// src/modals/PlanningProposalModal.ts
var import_obsidian8 = require("obsidian");
var PlanningProposalModal = class extends import_obsidian8.Modal {
  constructor(plugin, proposal) {
    super(plugin.app);
    this.plugin = plugin;
    this.proposal = proposal;
  }
  onOpen() {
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
    new import_obsidian8.Setting(contentEl).addButton(
      (button) => button.setButtonText("Crear bloques locales").setCta().onClick(async () => {
        for (const item of this.proposal.scheduled) {
          await this.plugin.taskService.update(
            SchedulingAlgorithm.applyProposal(item.task, item)
          );
        }
        await this.plugin.refreshViews();
        this.close();
      })
    ).addButton((button) => button.setButtonText("Cancelar").onClick(() => this.close()));
  }
};

// src/views/TaskDashboardView.ts
var import_obsidian12 = require("obsidian");

// src/views/TaskTable.ts
var import_obsidian11 = require("obsidian");

// src/modals/EditTaskModal.ts
var import_obsidian9 = require("obsidian");
var EditTaskModal = class extends import_obsidian9.Modal {
  constructor(plugin, task) {
    super(plugin.app);
    this.plugin = plugin;
    this.task = task;
  }
  onOpen() {
    var _a, _b, _c, _d;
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
    let project = (_a = this.task.project) != null ? _a : "";
    let category = (_b = this.task.category) != null ? _b : "";
    let tags = this.task.tags.join(", ");
    let energy = (_c = this.task.energy) != null ? _c : "";
    let context = (_d = this.task.context) != null ? _d : "";
    let dependencies = this.task.dependencies.join(", ");
    new import_obsidian9.Setting(contentEl).setName("Nombre").addText((text) => {
      text.setValue(title).onChange((value) => title = value);
      text.inputEl.focus();
    });
    new import_obsidian9.Setting(contentEl).setName("Descripcion").addTextArea((text) => text.setValue(description).onChange((value) => description = value));
    new import_obsidian9.Setting(contentEl).setName("Duracion").addText((text) => text.setValue(duration).onChange((value) => duration = value));
    new import_obsidian9.Setting(contentEl).setName("Estado").addDropdown((dropdown) => {
      for (const item of TASK_STATUSES) dropdown.addOption(item, item);
      dropdown.setValue(status).onChange((value) => status = value);
    });
    new import_obsidian9.Setting(contentEl).setName("Prioridad").addDropdown((dropdown) => {
      for (const item of TASK_PRIORITIES) dropdown.addOption(item, item);
      dropdown.setValue(priority).onChange((value) => priority = value);
    });
    new import_obsidian9.Setting(contentEl).setName("Deadline").addText((text) => {
      text.inputEl.type = "date";
      text.setValue(deadlineDate).onChange((value) => deadlineDate = value);
    }).addText((text) => {
      text.inputEl.type = "time";
      text.setValue(deadlineTime).onChange((value) => deadlineTime = value);
    });
    new import_obsidian9.Setting(contentEl).setName("Proyecto").addText((text) => text.setValue(project).onChange((value) => project = value));
    new import_obsidian9.Setting(contentEl).setName("Categoria").addText((text) => text.setValue(category).onChange((value) => category = value));
    new import_obsidian9.Setting(contentEl).setName("Tags").addText((text) => text.setValue(tags).onChange((value) => tags = value));
    new import_obsidian9.Setting(contentEl).setName("Energia").addDropdown((dropdown) => {
      dropdown.addOption("", "Sin filtro");
      for (const item of TASK_ENERGIES) dropdown.addOption(item, item);
      dropdown.setValue(energy).onChange((value) => energy = value);
    });
    new import_obsidian9.Setting(contentEl).setName("Contexto").addText((text) => text.setValue(context).onChange((value) => context = value));
    new import_obsidian9.Setting(contentEl).setName("Dependencias").addText((text) => text.setValue(dependencies).onChange((value) => dependencies = value));
    new import_obsidian9.Setting(contentEl).addButton(
      (button) => button.setButtonText("Guardar").setCta().onClick(async () => {
        const parsedDuration = parseDuration(duration);
        if (!title.trim()) {
          new import_obsidian9.Notice("Nombre requerido.");
          return;
        }
        if (!parsedDuration) {
          new import_obsidian9.Notice("Duracion invalida.");
          return;
        }
        const deadlineIso = deadlineDate && deadlineTime ? dateInputToIso(deadlineDate, deadlineTime) : void 0;
        await this.plugin.taskService.update({
          ...this.task,
          title,
          description,
          duration: parsedDuration,
          status,
          priority,
          deadline: deadlineIso,
          project: project || void 0,
          category: category || void 0,
          tags: splitList2(tags),
          energy: energy || void 0,
          context: context || void 0,
          dependencies: splitList2(dependencies)
        });
        await this.plugin.refreshViews();
        this.close();
      })
    ).addButton((button) => button.setButtonText("Cancelar").onClick(() => this.close()));
  }
};
function splitList2(value) {
  return value.split(",").map((item) => item.trim()).filter(Boolean);
}

// src/modals/ScheduleTaskModal.ts
var import_obsidian10 = require("obsidian");
var ScheduleTaskModal = class extends import_obsidian10.Modal {
  constructor(plugin, task) {
    super(plugin.app);
    this.plugin = plugin;
    this.task = task;
  }
  onOpen() {
    var _a;
    const { contentEl } = this;
    const defaultStart = (_a = parseDate(this.task.scheduled_start)) != null ? _a : /* @__PURE__ */ new Date();
    contentEl.empty();
    contentEl.addClass("task-assistant-modal");
    contentEl.createEl("h2", { text: "Programar tarea" });
    contentEl.createEl("p", {
      text: `${this.task.title} - ${formatDuration(this.task.duration)}`
    });
    let dateValue = toInputDate(defaultStart);
    let timeValue = toInputTime(defaultStart);
    new import_obsidian10.Setting(contentEl).setName("Inicio").addText((text) => {
      text.inputEl.type = "date";
      text.setValue(dateValue).onChange((value) => dateValue = value);
    }).addText((text) => {
      text.inputEl.type = "time";
      text.setValue(timeValue).onChange((value) => timeValue = value);
    });
    new import_obsidian10.Setting(contentEl).addButton(
      (button) => button.setButtonText("Guardar").setCta().onClick(async () => {
        const start = combineDateAndTime(dateValue, timeValue);
        if (!start) {
          new import_obsidian10.Notice("Fecha u hora invalida.");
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
    ).addButton(
      (button) => button.setButtonText("Quitar horario").onClick(async () => {
        await this.plugin.taskService.update({
          ...this.task,
          status: this.task.status === "scheduled" ? "pending" : this.task.status,
          scheduled_start: void 0,
          scheduled_end: void 0,
          schedule_source: void 0,
          schedule_missed: false,
          google_event_id: void 0,
          google_calendar_id: void 0
        });
        await this.plugin.refreshViews();
        this.close();
      })
    ).addButton((button) => button.setButtonText("Cancelar").onClick(() => this.close()));
  }
};

// src/views/TaskTable.ts
var TaskTable = class {
  constructor(plugin, container) {
    this.plugin = plugin;
    this.container = container;
  }
  render(tasks) {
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
    ["", "Tarea", "Tiempo", "Prioridad", "Fecha", "Programada", ""].forEach(
      (label) => head.createEl("th", { text: label })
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
  renderCompletionCell(row, task) {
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
  renderTitleCell(row, task) {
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
  renderActionsCell(row, task) {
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
  openContextMenu(event, task) {
    event.preventDefault();
    const menu = new import_obsidian11.Menu();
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
      var _a;
      await navigator.clipboard.writeText(`[[${(_a = task.source_path) != null ? _a : task.title}]]`);
    }));
    menu.addSeparator();
    menu.addItem((item) => item.setTitle("Eliminar").setIcon("trash-2").onClick(async () => {
      if (!window.confirm(`Eliminar "${task.title}"?`)) return;
      await this.plugin.taskService.delete(task);
      await this.plugin.refreshViews();
    }));
    menu.showAtMouseEvent(event);
  }
};
function iconButton(icon, label, onClick) {
  const button = document.createElement("button");
  button.addClass("task-assistant-icon-button");
  button.setAttr("aria-label", label);
  button.setAttr("title", label);
  (0, import_obsidian11.setIcon)(button, icon);
  button.onclick = () => {
    void onClick();
  };
  return button;
}
function rowClass(task) {
  const classes = ["task-assistant-row"];
  const deadline = parseDate(task.deadline);
  if (task.status === "completed") classes.push("is-completed");
  if (task.schedule_missed) classes.push("is-missed");
  if (deadline && deadline.getTime() < Date.now() && task.status !== "completed") classes.push("is-overdue");
  return classes.join(" ");
}

// src/views/TaskDashboardView.ts
var TASK_ASSISTANT_VIEW_TYPE = "task-assistant-view";
var FILTERS = [
  { id: "all", label: "Todas" },
  { id: "today", label: "Hoy" },
  { id: "quick", label: "Rapidas" },
  { id: "unscheduled", label: "Sin programar" },
  { id: "overdue", label: "Vencidas" },
  { id: "scheduled", label: "Programadas" },
  { id: "completed", label: "Completadas" },
  { id: "rescheduled", label: "Reprogramadas" }
];
var TaskDashboardView = class extends import_obsidian12.ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    __publicField(this, "filter", "quick");
    __publicField(this, "query", "");
  }
  getViewType() {
    return TASK_ASSISTANT_VIEW_TYPE;
  }
  getDisplayText() {
    return "Task Assistant";
  }
  getIcon() {
    return "list-checks";
  }
  async onOpen() {
    await this.plugin.taskService.refresh();
    this.render();
  }
  async refresh() {
    await this.plugin.taskService.refresh();
    this.render();
  }
  render() {
    const root = this.containerEl.children[1];
    root.empty();
    root.addClass("task-assistant-view");
    this.renderHeader(root);
    this.renderQuickCapture(root);
    this.renderToolbar(root);
    const tableContainer = root.createDiv("task-assistant-table-wrap");
    this.renderTable(tableContainer);
  }
  renderHeader(root) {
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
  renderQuickCapture(root) {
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
  renderToolbar(root) {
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
  renderTable(container) {
    const tasks = this.plugin.taskService.filtered(this.filter, this.query);
    new TaskTable(this.plugin, container).render(tasks);
  }
};
function metric(parent, label, value) {
  const item = parent.createDiv("task-assistant-metric");
  item.createSpan({ cls: "task-assistant-metric-value", text: value });
  item.createSpan({ cls: "task-assistant-metric-label", text: label });
}
function iconAction(icon, label, onClick, text) {
  const button = document.createElement("button");
  button.addClass("task-assistant-action-button");
  button.setAttr("title", label);
  button.setAttr("aria-label", label);
  const iconSpan = button.createSpan("task-assistant-action-icon");
  (0, import_obsidian12.setIcon)(iconSpan, icon);
  button.createSpan({ text });
  button.onclick = onClick;
  return button;
}

// src/main.ts
var TaskAssistantPlugin = class extends import_obsidian13.Plugin {
  constructor() {
    super(...arguments);
    __publicField(this, "settings", normalizeSettings(null));
    __publicField(this, "repository");
    __publicField(this, "taskService");
    __publicField(this, "planner");
    __publicField(this, "reschedulingService");
    __publicField(this, "calendarSync");
    __publicField(this, "syncTimerId");
  }
  async onload() {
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
  onunload() {
    if (this.syncTimerId !== void 0) {
      window.clearInterval(this.syncTimerId);
      this.syncTimerId = void 0;
    }
  }
  async loadSettings() {
    this.settings = normalizeSettings(await this.loadData());
  }
  async saveSettings() {
    await this.saveData(this.settings);
  }
  async activateView() {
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
  async refreshViews() {
    const leaves = this.app.workspace.getLeavesOfType(TASK_ASSISTANT_VIEW_TYPE);
    for (const leaf of leaves) {
      if (leaf.view instanceof TaskDashboardView) {
        await leaf.view.refresh();
      }
    }
  }
  async openTaskFile(task) {
    if (!task.source_path) {
      new import_obsidian13.Notice("Tarea sin archivo asociado.");
      return;
    }
    const file = this.app.vault.getAbstractFileByPath(task.source_path);
    if (!(file instanceof import_obsidian13.TFile)) {
      new import_obsidian13.Notice("Archivo de tarea no encontrado.");
      return;
    }
    await this.app.workspace.getLeaf(false).openFile(file);
  }
  async planToday() {
    await this.taskService.refresh();
    const now = /* @__PURE__ */ new Date();
    const proposal = this.planner.propose(this.taskService.getAll(), now, endOfDay(now));
    new PlanningProposalModal(this, proposal).open();
  }
  async rescheduleMissed(showWhenEmpty = true) {
    try {
      await this.taskService.refresh();
      const result = await this.reschedulingService.markAndMaybeReschedule();
      await this.refreshViews();
      if (showWhenEmpty && result.missed.length === 0) {
        new import_obsidian13.Notice("No hay tareas incumplidas.");
      }
    } catch (error) {
      notifyError(error);
    }
  }
  async syncCalendar() {
    try {
      await this.calendarSync.syncNow();
    } catch (error) {
      notifyError(error);
    }
  }
  resetSyncTimer() {
    if (this.syncTimerId !== void 0) {
      window.clearInterval(this.syncTimerId);
      this.syncTimerId = void 0;
    }
    const interval = this.settings.syncIntervalMinutes;
    if (interval > 0) {
      this.syncTimerId = window.setInterval(() => {
        void this.syncCalendar();
      }, interval * 60 * 1e3);
      this.registerInterval(this.syncTimerId);
    }
  }
  addCommands() {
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
        var _a;
        const markdownView = view instanceof import_obsidian13.MarkdownView ? view : this.app.workspace.getActiveViewOfType(import_obsidian13.MarkdownView);
        const selected = (_a = markdownView == null ? void 0 : markdownView.editor.getSelection().trim()) != null ? _a : "";
        if (!selected) {
          new import_obsidian13.Notice("Seleccion vacia.");
          return;
        }
        const title = selected.split(/\r?\n/)[0].slice(0, 120);
        const source = (markdownView == null ? void 0 : markdownView.file) ? this.app.fileManager.generateMarkdownLink(markdownView.file, "") : void 0;
        new NewTaskModal(this, {
          title,
          description: selected,
          source_note: source
        }).open();
      }
    });
  }
  registerTaskFileEvents() {
    const maybeRefresh = (file) => {
      if (file instanceof import_obsidian13.TFile && this.repository.isTaskPath(file.path)) {
        window.setTimeout(() => {
          void this.refreshViews();
        }, 100);
      }
    };
    this.registerEvent(this.app.vault.on("create", maybeRefresh));
    this.registerEvent(this.app.vault.on("modify", maybeRefresh));
    this.registerEvent(this.app.vault.on("delete", maybeRefresh));
  }
  async onLayoutReady() {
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
};
