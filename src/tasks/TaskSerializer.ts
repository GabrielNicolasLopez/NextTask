import {
  Task,
  normalizeDuration,
  normalizeEnergy,
  normalizePriority,
  normalizeStatus,
  toArray
} from "./Task";
import { createUuid } from "../utils/UUID";
import { nowIso } from "../utils/DateUtils";

type Frontmatter = Record<string, unknown>;

export function serializeTask(task: Task): string {
  const lines: string[] = ["---"];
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

export function parseTaskMarkdown(content: string, path: string, defaultDuration: number): Task | null {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match) return null;

  const frontmatter = parseFrontmatter(match[1]);
  if (frontmatter.task_assistant !== true && frontmatter.task_assistant !== "true") {
    return null;
  }

  const body = content.slice(match[0].length);
  const cleanBody = body.replace(/^# .*(?:\r?\n)+/, "").trim();
  const createdAt = stringOrUndefined(frontmatter.created_at) ?? nowIso();
  const updatedAt = stringOrUndefined(frontmatter.updated_at) ?? createdAt;
  const title = stringOrUndefined(frontmatter.title) ?? path.split("/").pop()?.replace(/\.md$/i, "") ?? "Untitled task";

  return {
    id: stringOrUndefined(frontmatter.id) ?? createUuid(),
    title,
    duration: normalizeDuration(frontmatter.duration, defaultDuration),
    status: normalizeStatus(frontmatter.status),
    priority: normalizePriority(frontmatter.priority),
    description: stringOrUndefined(frontmatter.description) ?? cleanBody,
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

function parseFrontmatter(source: string): Frontmatter {
  const result: Frontmatter = {};
  const lines = source.split(/\r?\n/);
  let currentArrayKey: string | null = null;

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

function parseScalar(value: string): unknown {
  const trimmed = value.trim();
  if (trimmed === "true") return true;
  if (trimmed === "false") return false;
  if (trimmed === "null") return undefined;
  if (/^-?\d+(?:\.\d+)?$/.test(trimmed)) return Number(trimmed);

  if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
    const inner = trimmed.slice(1, -1).trim();
    if (!inner) return [];
    return inner.split(",").map((part) => stripQuotes(part.trim()));
  }

  return stripQuotes(trimmed);
}

function stripQuotes(value: string): string {
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1).replace(/\\"/g, '"').replace(/\\\\/g, "\\");
  }
  return value;
}

function writeScalar(lines: string[], key: string, value: string | number | boolean): void {
  lines.push(`${key}: ${formatScalar(value)}`);
}

function writeOptional(lines: string[], key: string, value?: string): void {
  if (value !== undefined && value !== "") {
    writeScalar(lines, key, value);
  }
}

function writeArray(lines: string[], key: string, values: string[]): void {
  if (!values.length) {
    lines.push(`${key}: []`);
    return;
  }

  lines.push(`${key}:`);
  for (const value of values) {
    lines.push(`  - ${formatScalar(value)}`);
  }
}

function formatScalar(value: string | number | boolean): string {
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return `"${value.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

function stringOrUndefined(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
}

function numberOrDefault(value: unknown, fallback: number): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function normalizeScheduleSource(value: unknown): "manual" | "assistant" | undefined {
  const raw = String(value ?? "").trim();
  return raw === "manual" || raw === "assistant" ? raw : undefined;
}
