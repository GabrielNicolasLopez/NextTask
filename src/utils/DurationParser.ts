const DURATION_PART = /(\d+(?:[.,]\d+)?)\s*(h|hr|hrs|hour|hours|hora|horas|m|min|mins|minute|minutes|minuto|minutos)\b/gi;

export function parseDuration(input: unknown): number | null {
  if (typeof input === "number" && Number.isFinite(input)) {
    return Math.max(0, Math.round(input));
  }

  const raw = String(input ?? "").trim().toLowerCase();
  if (!raw) return null;

  if (/^\d+$/.test(raw)) {
    return Number(raw);
  }

  let total = 0;
  let matched = false;
  const compact = raw.replace(/\s+/g, " ");
  let match: RegExpExecArray | null;
  DURATION_PART.lastIndex = 0;

  while ((match = DURATION_PART.exec(compact)) !== null) {
    matched = true;
    const amount = Number(match[1].replace(",", "."));
    const unit = match[2];
    if (unit.startsWith("h") || unit.startsWith("hora")) {
      total += amount * 60;
    } else {
      total += amount;
    }
  }

  if (!matched) {
    const joined = raw.replace(/\s+/g, "");
    const compactMatch = joined.match(/^(\d+)h(?:(\d+)m?)?$/);
    if (compactMatch) {
      return Number(compactMatch[1]) * 60 + Number(compactMatch[2] ?? 0);
    }
    return null;
  }

  return Math.max(0, Math.round(total));
}

export function formatDuration(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes || 0));
  const hours = Math.floor(safe / 60);
  const mins = safe % 60;

  if (hours > 0 && mins > 0) return `${hours} h ${mins} min`;
  if (hours > 0) return `${hours} h`;
  return `${mins} min`;
}
