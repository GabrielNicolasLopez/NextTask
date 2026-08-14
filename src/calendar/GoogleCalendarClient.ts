import { BusyBlock } from "../planner/AvailabilityCalculator";

export interface CalendarInfo {
  id: string;
  summary: string;
  primary?: boolean;
  accessRole?: string;
}

export interface CalendarEventInput {
  calendarId: string;
  taskId: string;
  title: string;
  description?: string;
  start: string;
  end: string;
}

export interface CalendarEvent {
  id: string;
  calendarId: string;
  taskId?: string;
  title: string;
  start: string;
  end: string;
  updated?: string;
}

export interface GoogleCalendarClient {
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  listCalendars(): Promise<CalendarInfo[]>;
  getFreeBusy(calendarIds: string[], start: Date, end: Date): Promise<BusyBlock[]>;
  createEvent(input: CalendarEventInput): Promise<CalendarEvent>;
  updateEvent(eventId: string, input: CalendarEventInput): Promise<CalendarEvent>;
  deleteEvent(calendarId: string, eventId: string): Promise<void>;
  findEventForTask(taskId: string): Promise<CalendarEvent | null>;
  syncChanges(): Promise<CalendarEvent[]>;
}

export class OfflineGoogleCalendarClient implements GoogleCalendarClient {
  async connect(): Promise<void> {
    throw new Error("Google Calendar OAuth no configurado.");
  }

  async disconnect(): Promise<void> {
    return;
  }

  async listCalendars(): Promise<CalendarInfo[]> {
    return [];
  }

  async getFreeBusy(): Promise<BusyBlock[]> {
    return [];
  }

  async createEvent(): Promise<CalendarEvent> {
    throw new Error("Google Calendar no conectado.");
  }

  async updateEvent(): Promise<CalendarEvent> {
    throw new Error("Google Calendar no conectado.");
  }

  async deleteEvent(): Promise<void> {
    throw new Error("Google Calendar no conectado.");
  }

  async findEventForTask(): Promise<CalendarEvent | null> {
    return null;
  }

  async syncChanges(): Promise<CalendarEvent[]> {
    return [];
  }
}
