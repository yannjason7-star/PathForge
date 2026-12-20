export type CalendarEventInput = {
  uid?: string;
  title: string;
  description?: string | null;
  location?: string | null;
  start: string | Date;
  durationMinutes?: number;
};

function toDate(value: string | Date): Date {
  return value instanceof Date ? value : new Date(value);
}

function formatIcsUtc(date: Date): string {
  return date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function slugify(value: string): string {
  return (
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "pathforge-session"
  );
}

function buildUid(event: CalendarEventInput, start: Date): string {
  if (event.uid) return event.uid;
  const random =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2);
  return `pathforge-${start.getTime()}-${random}@pathforge.app`;
}

function eventWindow(event: CalendarEventInput): { start: Date; end: Date } {
  const start = toDate(event.start);
  const durationMinutes = event.durationMinutes ?? 60;
  const end = new Date(start.getTime() + durationMinutes * 60_000);
  return { start, end };
}

/** Builds an RFC 5545 iCalendar document (CRLF line endings, escaped text). */
export function buildIcsContent(event: CalendarEventInput): string {
  const { start, end } = eventWindow(event);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//PathForge//Mentorat//FR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${buildUid(event, start)}`,
    `DTSTAMP:${formatIcsUtc(new Date())}`,
    `DTSTART:${formatIcsUtc(start)}`,
    `DTEND:${formatIcsUtc(end)}`,
    `SUMMARY:${escapeIcsText(event.title)}`,
    `DESCRIPTION:${escapeIcsText(event.description || "Session de mentorat PathForge")}`,
  ];

  if (event.location) {
    lines.push(`LOCATION:${escapeIcsText(event.location)}`);
  }

  lines.push("STATUS:CONFIRMED", "END:VEVENT", "END:VCALENDAR");
  return `${lines.join("\r\n")}\r\n`;
}

/** Triggers a client-side .ics download. */
export function downloadIcsEvent(event: CalendarEventInput): void {
  const content = buildIcsContent(event);
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${slugify(event.title)}.ics`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Builds a direct "add to Google Calendar" template URL. */
export function buildGoogleCalendarUrl(event: CalendarEventInput): string {
  const { start, end } = eventWindow(event);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: event.title,
    dates: `${formatIcsUtc(start)}/${formatIcsUtc(end)}`,
    details: event.description || "Session de mentorat PathForge",
  });
  if (event.location) params.set("location", event.location);
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
