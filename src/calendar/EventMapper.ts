import { Task } from "../tasks/Task";
import { CalendarEventInput } from "./GoogleCalendarClient";

export function taskToEventInput(task: Task, calendarId: string): CalendarEventInput {
  if (!task.scheduled_start || !task.scheduled_end) {
    throw new Error("Task has no scheduled block.");
  }

  return {
    calendarId,
    taskId: task.id,
    title: task.title,
    description: buildEventDescription(task),
    start: task.scheduled_start,
    end: task.scheduled_end
  };
}

function buildEventDescription(task: Task): string {
  const lines = [
    "Created by Task Assistant.",
    "",
    `Task ID: ${task.id}`,
    task.project ? `Project: ${task.project}` : "",
    task.description
  ].filter(Boolean);

  return lines.join("\n");
}
