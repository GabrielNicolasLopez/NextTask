import { GoogleCalendarClient } from "./GoogleCalendarClient";
import { BusyBlock } from "../planner/AvailabilityCalculator";
import { Task } from "../tasks/Task";
import { Planner } from "../planner/Planner";

export class FreeBusyService {
  constructor(
    private readonly client: GoogleCalendarClient,
    private readonly planner: Planner
  ) {}

  async getBusy(calendarIds: string[], start: Date, end: Date, tasks: Task[]): Promise<BusyBlock[]> {
    const calendarBusy = await this.client.getFreeBusy(calendarIds, start, end);
    return [...calendarBusy, ...this.planner.busyFromTasks(tasks)];
  }
}
