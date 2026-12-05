import { describe, expect, it } from "vitest";
import { buildCalendar, describeReminder, formatTime, isReminder, nextOccurrence } from "./reminders";
import type { Habit } from "./types";

const habit = (over: Partial<Habit> = {}): Habit => ({
  id: "h1", name: "Programar", unit: "duration", unitLabel: "minutos", dailyGoal: 30,
  color: "progress", createdAt: "2026-11-01T00:00:00.000Z", archived: false, ...over,
});

describe("isReminder", () => {
  it("acepta una hora válida y cada repetición", () => {
    expect(isReminder({ time: "06:30", repeat: "weekdays" })).toBe(true);
    expect(isReminder({ time: "18:10", repeat: "daily" })).toBe(true);
    expect(isReminder({ time: "09:00", repeat: "monthly", dayOfMonth: 30 })).toBe(true);
  });
  it("rechaza horas imposibles y días de mes fuera de rango", () => {
    expect(isReminder({ time: "24:00", repeat: "daily" })).toBe(false);
    expect(isReminder({ time: "6:30", repeat: "daily" })).toBe(false);
    expect(isReminder({ time: "09:00", repeat: "monthly" })).toBe(false);
    expect(isReminder({ time: "09:00", repeat: "monthly", dayOfMonth: 32 })).toBe(false);
    expect(isReminder({ time: "09:00", repeat: "yearly" })).toBe(false);
  });
});

describe("nextOccurrence", () => {
  it("devuelve hoy si la hora aún no pasa", () => {
    const next = nextOccurrence({ time: "18:10", repeat: "daily" }, new Date(2026, 10, 30, 9, 0));
    expect(next).toEqual(new Date(2026, 10, 30, 18, 10));
  });
  it("pasa a mañana si la hora ya pasó", () => {
    const next = nextOccurrence({ time: "18:10", repeat: "daily" }, new Date(2026, 10, 30, 19, 0));
    expect(next).toEqual(new Date(2026, 11, 1, 18, 10));
  });
  it("salta el fin de semana en lunes a viernes", () => {
    // 2026-12-04 es viernes; después de las 6:30 el siguiente es el lunes 7.
    const next = nextOccurrence({ time: "06:30", repeat: "weekdays" }, new Date(2026, 11, 4, 7, 0));
    expect(next).toEqual(new Date(2026, 11, 7, 6, 30));
  });
  it("usa el último día en meses sin el día elegido", () => {
    const next = nextOccurrence({ time: "09:00", repeat: "monthly", dayOfMonth: 30 }, new Date(2027, 1, 1, 8, 0));
    expect(next).toEqual(new Date(2027, 1, 28, 9, 0));
  });
  it("vuelve al día elegido en el mes siguiente", () => {
    const next = nextOccurrence({ time: "09:00", repeat: "monthly", dayOfMonth: 30 }, new Date(2027, 1, 28, 10, 0));
    expect(next).toEqual(new Date(2027, 2, 30, 9, 0));
  });
});

describe("textos", () => {
  it("formatea la hora en 12 horas", () => {
    expect(formatTime("18:10")).toBe("6:10 p. m.");
    expect(formatTime("06:30")).toBe("6:30 a. m.");
    expect(formatTime("00:05")).toBe("12:05 a. m.");
    expect(formatTime("12:00")).toBe("12:00 p. m.");
  });
  it("describe cada repetición", () => {
    expect(describeReminder({ time: "18:10", repeat: "daily" })).toBe("Todos los días · 6:10 p. m.");
    expect(describeReminder({ time: "06:30", repeat: "weekdays" })).toBe("Lunes a viernes · 6:30 a. m.");
    expect(describeReminder({ time: "09:00", repeat: "monthly", dayOfMonth: 30 })).toBe("Cada día 30 · 9:00 a. m.");
  });
});

describe("buildCalendar", () => {
  const now = new Date(Date.UTC(2026, 10, 30, 15, 0, 0));
  const ics = (habits: Habit[]) => buildCalendar(habits, { appUrl: "https://momentum.test/", now });

  it("crea un evento con alarma por cada hábito activo con recordatorio", () => {
    const out = ics([
      habit({ reminder: { time: "18:10", repeat: "daily" } }),
      habit({ id: "h2", name: "Sin aviso" }),
      habit({ id: "h3", name: "Archivado", archived: true, reminder: { time: "07:00", repeat: "daily" } }),
    ]);
    expect(out.match(/BEGIN:VEVENT/g)).toHaveLength(1);
    expect(out).toContain("SUMMARY:Programar");
    expect(out).toContain("UID:h1@momentum");
    expect(out).toContain("DTSTART:20261130T181000");
    expect(out).toContain("RRULE:FREQ=DAILY");
    expect(out).toContain("BEGIN:VALARM");
    expect(out).toContain("TRIGGER:PT0M");
    expect(out).toContain("URL:https://momentum.test/");
    expect(out.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(out.endsWith("END:VCALENDAR\r\n")).toBe(true);
  });

  it("traduce lunes a viernes y el día del mes a reglas de calendario", () => {
    const out = ics([
      habit({ id: "bici", name: "Bici", reminder: { time: "06:30", repeat: "weekdays" } }),
      habit({ id: "ahorro", name: "Ahorro", reminder: { time: "09:00", repeat: "monthly", dayOfMonth: 30 } }),
    ]);
    expect(out).toContain("RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR");
    expect(out).toContain("RRULE:FREQ=MONTHLY;BYMONTHDAY=28,29,30;BYSETPOS=-1");
  });

  it("escapa caracteres especiales del nombre", () => {
    const out = ics([habit({ name: "Java, Spring; y más", reminder: { time: "18:10", repeat: "daily" } })]);
    expect(out).toContain("SUMMARY:Java\\, Spring\\; y más");
  });

  it("ninguna línea supera 75 octetos", () => {
    const out = ics([habit({ name: "Un nombre muy largo ".repeat(8), why: "Porque ".repeat(30), reminder: { time: "18:10", repeat: "daily" } })]);
    for (const line of out.split("\r\n")) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
  });
});
