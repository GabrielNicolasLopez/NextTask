# Task Assistant for Obsidian

Local-first Obsidian plugin for task management by duration, priority, deadline,
context, energy, and scheduling windows.

## Development

```bash
pnpm install
pnpm run build
```

Copy `manifest.json`, `main.js`, and `styles.css` into:

```text
<vault>/.obsidian/plugins/task-assistant/
```

Then enable **Task Assistant** in Obsidian community plugins.

## Status

Implemented:

- Markdown file per task with stable UUID.
- Dashboard view, ribbon action, command palette commands.
- Quick capture syntax: `Task name / 30m / alta`.
- Filters: all, today, quick, unscheduled, overdue, scheduled, completed,
  rescheduled.
- Duration parser and formatting.
- Local planner using configured planning windows, buffers, priority, deadlines,
  and scheduled task conflicts.
- "Tengo X minutos" helper with single-task results and packed combinations.
- Settings tab for folders, defaults, planner, rescheduling, and Google Calendar
  placeholders.

Google Calendar integration is represented by a typed client boundary and
offline-safe placeholders. Real OAuth credentials are intentionally not stored
in task Markdown files.
