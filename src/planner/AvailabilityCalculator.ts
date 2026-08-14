import { TaskAssistantSettings } from "../settings/Settings";
import { addMinutes, clampDate, minutesBetween, startOfDay } from "../utils/DateUtils";

export interface TimeWindow {
  start: Date;
  end: Date;
}

export interface BusyBlock {
  start: Date;
  end: Date;
  label?: string;
}

export class AvailabilityCalculator {
  static getPlanningWindows(settings: TaskAssistantSettings, start: Date, end: Date): TimeWindow[] {
    const windows: TimeWindow[] = [];
    let cursor = startOfDay(start);

    while (cursor.getTime() <= end.getTime()) {
      const day = cursor.getDay();
      const daySettings = settings.planningWindows[String(day)];

      if (daySettings?.enabled) {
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

  static subtractBusy(windows: TimeWindow[], busyBlocks: BusyBlock[], bufferMinutes: number): TimeWindow[] {
    const busy = busyBlocks
      .map((block) => ({
        start: addMinutes(block.start, -bufferMinutes),
        end: addMinutes(block.end, bufferMinutes)
      }))
      .sort((a, b) => a.start.getTime() - b.start.getTime());

    const free: TimeWindow[] = [];

    for (const window of windows) {
      let segments: TimeWindow[] = [{ ...window }];

      for (const block of busy) {
        segments = segments.flatMap((segment) => subtractOne(segment, block));
      }

      free.push(...segments.filter((segment) => minutesBetween(segment.start, segment.end) > 0));
    }

    return free.sort((a, b) => a.start.getTime() - b.start.getTime());
  }

  static freeWindows(
    settings: TaskAssistantSettings,
    start: Date,
    end: Date,
    busyBlocks: BusyBlock[]
  ): TimeWindow[] {
    return this.subtractBusy(
      this.getPlanningWindows(settings, start, end),
      busyBlocks,
      settings.bufferMinutes
    );
  }
}

function subtractOne(window: TimeWindow, busy: TimeWindow): TimeWindow[] {
  if (busy.end.getTime() <= window.start.getTime() || busy.start.getTime() >= window.end.getTime()) {
    return [window];
  }

  const result: TimeWindow[] = [];
  if (busy.start.getTime() > window.start.getTime()) {
    result.push({ start: window.start, end: minDate(busy.start, window.end) });
  }
  if (busy.end.getTime() < window.end.getTime()) {
    result.push({ start: maxDate(busy.end, window.start), end: window.end });
  }
  return result;
}

function timeOnDate(day: Date, value: string): Date | null {
  const match = value.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, minute, 0, 0);
}

function minDate(left: Date, right: Date): Date {
  return left.getTime() < right.getTime() ? left : right;
}

function maxDate(left: Date, right: Date): Date {
  return left.getTime() > right.getTime() ? left : right;
}
