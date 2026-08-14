import { CreateTaskInput, normalizePriority } from "./Task";
import { parseDuration } from "../utils/DurationParser";

export function parseQuickTask(input: string, defaultDuration: number): CreateTaskInput {
  const parts = input
    .split("/")
    .map((part) => part.trim())
    .filter(Boolean);

  const title = parts.shift() ?? "";
  const result: CreateTaskInput = {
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
      result.tags = [...(result.tags ?? []), part.slice(1)];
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
