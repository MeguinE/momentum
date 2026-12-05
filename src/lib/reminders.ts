/**
 * Recordatorios a hora fija (docs/vision.md: el fallo principal es olvidarse).
 *
 * La app es estática y no tiene un servidor que envíe notificaciones push a
 * una hora. En su lugar, cada recordatorio se exporta como un evento
 * repetitivo con alarma en un archivo de calendario (.ics). El calendario del
 * celular y de la laptop es quien avisa, aunque Momentum esté cerrado.
 */
import type { Habit, HabitReminder } from "./types";

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const REPEATS = new Set(["daily", "weekdays", "monthly"]);

export function isReminder(value: unknown): value is HabitReminder {
  if (!value || typeof value !== "object") return false;
  const r = value as Record<string, unknown>;
  if (typeof r.time !== "string" || !TIME.test(r.time)) return false;
  if (typeof r.repeat !== "string" || !REPEATS.has(r.repeat)) return false;
  if (r.repeat !== "monthly") return true;
  return typeof r.dayOfMonth === "number" && Number.isInteger(r.dayOfMonth) && r.dayOfMonth >= 1 && r.dayOfMonth <= 31;
}

function parts(time: string): [number, number] {
  const [h, m] = time.split(":").map(Number);
  return [h, m];
}

const daysIn = (year: number, month: number) => new Date(year, month + 1, 0).getDate();

/** Día real del aviso mensual: el elegido, o el último si el mes es más corto. */
function monthlyDay(year: number, month: number, day: number) {
  return Math.min(day, daysIn(year, month));
}

/** Próxima vez que sonará el recordatorio, a partir de `from` (incluido). */
export function nextOccurrence(reminder: HabitReminder, from: Date = new Date()): Date {
  const [h, m] = parts(reminder.time);
  if (reminder.repeat === "monthly") {
    const day = reminder.dayOfMonth ?? 1;
    for (let i = 0; i < 2; i++) {
      const y = from.getFullYear(), mo = from.getMonth() + i;
      const at = new Date(y, mo, 1, h, m);
      at.setDate(monthlyDay(at.getFullYear(), at.getMonth(), day));
      if (at >= from) return at;
    }
  }
  const at = new Date(from.getFullYear(), from.getMonth(), from.getDate(), h, m);
  for (let i = 0; i < 8; i++) {
    const weekday = at.getDay();
    const allowed = reminder.repeat !== "weekdays" || (weekday >= 1 && weekday <= 5);
    if (allowed && at >= from) return at;
    at.setDate(at.getDate() + 1);
  }
  return at;
}

export function formatTime(time: string): string {
  const [h, m] = parts(time);
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, "0")} ${h < 12 ? "a. m." : "p. m."}`;
}

export function describeReminder(reminder: HabitReminder): string {
  const when = reminder.repeat === "daily" ? "Todos los días"
    : reminder.repeat === "weekdays" ? "Lunes a viernes"
    : `Cada día ${reminder.dayOfMonth}`;
  return `${when} · ${formatTime(reminder.time)}`;
}

/** Fecha corta y humana del próximo aviso: "hoy", "mañana" o "lun 7 dic". */
export function describeNext(next: Date, now: Date = new Date()): string {
  const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diff = Math.round((day(next) - day(now)) / 86_400_000);
  const time = formatTime(`${String(next.getHours()).padStart(2, "0")}:${String(next.getMinutes()).padStart(2, "0")}`);
  if (diff === 0) return `Hoy, ${time}`;
  if (diff === 1) return `Mañana, ${time}`;
  const label = next.toLocaleDateString("es-MX", { weekday: "short", day: "numeric", month: "short" }).replace(/\./g, "");
  return `${label}, ${time}`;
}

function rrule(reminder: HabitReminder): string {
  if (reminder.repeat === "daily") return "FREQ=DAILY";
  if (reminder.repeat === "weekdays") return "FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR";
  const day = reminder.dayOfMonth ?? 1;
  if (day <= 28) return `FREQ=MONTHLY;BYMONTHDAY=${day}`;
  // El último de estos días que exista en el mes: el 30, o el 28/29 en febrero.
  const days = Array.from({ length: day - 27 }, (_, i) => 28 + i).join(",");
  return `FREQ=MONTHLY;BYMONTHDAY=${days};BYSETPOS=-1`;
}

const pad = (n: number) => String(n).padStart(2, "0");
const localStamp = (d: Date) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
const utcStamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

function escape(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

/** RFC 5545: líneas de máximo 75 octetos; la continuación empieza con un espacio. */
function fold(line: string): string {
  const encoder = new TextEncoder();
  const out: string[] = [];
  let current = "";
  for (const char of line) {
    const limit = out.length === 0 ? 75 : 74;
    if (encoder.encode(current + char).length > limit) {
      out.push(current);
      current = char;
    } else current += char;
  }
  out.push(current);
  return out.join("\r\n ");
}

export interface CalendarOptions { appUrl: string; now?: Date }

export function buildCalendar(habits: Habit[], { appUrl, now = new Date() }: CalendarOptions): string {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Momentum//Recordatorios//ES", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:Momentum"];
  for (const habit of habits) {
    if (habit.archived || !isReminder(habit.reminder)) continue;
    const start = nextOccurrence(habit.reminder, now);
    const note = [habit.why, `Regístralo en Momentum: ${appUrl}`].filter(Boolean).join("\n\n");
    lines.push(
      "BEGIN:VEVENT",
      `UID:${habit.id}@momentum`,
      `DTSTAMP:${utcStamp(now)}`,
      `DTSTART:${localStamp(start)}`,
      "DURATION:PT15M",
      `RRULE:${rrule(habit.reminder)}`,
      `SUMMARY:${escape(habit.name)}`,
      `DESCRIPTION:${escape(note)}`,
      `URL:${appUrl}`,
      "TRANSP:TRANSPARENT",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${escape(habit.name)}`,
      "TRIGGER:PT0M",
      "END:VALARM",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}
