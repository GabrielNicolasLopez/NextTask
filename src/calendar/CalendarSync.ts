import { Notice } from "obsidian";
import { GoogleCalendarClient } from "./GoogleCalendarClient";

export class CalendarSync {
  constructor(private readonly client: GoogleCalendarClient) {}

  async syncNow(): Promise<void> {
    const changes = await this.client.syncChanges();
    if (changes.length === 0) {
      new Notice("Google Calendar: sin cambios.");
    } else {
      new Notice(`Google Calendar: ${changes.length} cambios recibidos.`);
    }
  }
}
