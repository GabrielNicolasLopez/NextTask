import { Modal, Setting } from "obsidian";

export class ConflictModal extends Modal {
  constructor(
    app: ConstructorParameters<typeof Modal>[0],
    private readonly title: string,
    private readonly obsidianValue: string,
    private readonly calendarValue: string,
    private readonly onChoose: (source: "obsidian" | "calendar") => void
  ) {
    super(app);
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("task-assistant-modal");
    contentEl.createEl("h2", { text: "Conflicto" });
    contentEl.createEl("p", { text: this.title });
    contentEl.createEl("pre", { text: `Obsidian: ${this.obsidianValue}\nCalendar: ${this.calendarValue}` });

    new Setting(contentEl)
      .addButton((button) =>
        button.setButtonText("Obsidian").setCta().onClick(() => {
          this.onChoose("obsidian");
          this.close();
        })
      )
      .addButton((button) =>
        button.setButtonText("Calendar").onClick(() => {
          this.onChoose("calendar");
          this.close();
        })
      );
  }
}
