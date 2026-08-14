import { PlanningProposal } from "../planner/SchedulingAlgorithm";
import { formatDateTime, toLocalIso } from "../utils/DateUtils";
import { formatDuration } from "../utils/DurationParser";

export function renderPlannerSummary(container: HTMLElement, proposal: PlanningProposal): void {
  container.empty();
  container.createEl("h3", { text: "Propuesta de planificacion" });

  for (const item of proposal.scheduled) {
    const row = container.createDiv("task-assistant-proposal-row");
    row.createSpan({ text: `${formatDateTime(toLocalIso(item.start))} - ${formatDateTime(toLocalIso(item.end))}` });
    row.createSpan({ text: item.task.title });
    row.createSpan({ text: formatDuration(item.task.duration) });
  }

  if (proposal.unscheduled.length > 0) {
    container.createEl("h4", { text: "No programadas" });
    for (const item of proposal.unscheduled) {
      const row = container.createDiv("task-assistant-proposal-row task-assistant-unscheduled-row");
      row.createSpan({ text: item.task.title });
      row.createSpan({ text: item.reason });
    }
  }
}
