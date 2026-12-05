import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { $habitData } from "../../lib/stores/habitsStore";
import { createEmptyData } from "../../lib/storage/storage";
import type { Habit } from "../../lib/types";
import ReminderPanel from "./ReminderPanel";

const base = { unit: "boolean" as const, color: "progress", createdAt: "2026-11-01T00:00:00.000Z", archived: false };
const now = new Date(2026, 10, 30, 9, 0);

function setHabits(habits: Habit[]) {
  $habitData.set({ ...createEmptyData(), habits });
}

afterEach(() => { cleanup(); vi.restoreAllMocks(); });
beforeEach(() => setHabits([]));

describe("ReminderPanel", () => {
  it("explica cómo activar avisos cuando no hay ninguno", () => {
    setHabits([{ ...base, id: "a", name: "Sin aviso" }]);
    render(<ReminderPanel now={now} />);
    expect(screen.getByText(/activa “avisarme a una hora”/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /agregar a mi calendario/i })).toBeDisabled();
  });

  it("ordena los avisos por el más próximo y muestra cuándo suena", () => {
    setHabits([
      { ...base, id: "p", name: "Programar", reminder: { time: "18:10", repeat: "daily" } },
      { ...base, id: "b", name: "Bici", reminder: { time: "06:30", repeat: "weekdays" } },
    ]);
    render(<ReminderPanel now={now} />);
    const items = screen.getAllByRole("listitem");
    expect(items[0]).toHaveTextContent("Programar");
    expect(items[0]).toHaveTextContent("Hoy, 6:10 p. m.");
    expect(items[1]).toHaveTextContent("Bici");
    expect(items[1]).toHaveTextContent("Mañana, 6:30 a. m.");
  });

  it("descarga el archivo de calendario y muestra los pasos", () => {
    setHabits([{ ...base, id: "p", name: "Programar", reminder: { time: "18:10", repeat: "daily" } }]);
    const create = vi.fn(() => "blob:momentum");
    Object.assign(URL, { createObjectURL: create, revokeObjectURL: vi.fn() });
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    render(<ReminderPanel now={now} />);
    fireEvent.click(screen.getByRole("button", { name: /agregar a mi calendario/i }));
    expect(create).toHaveBeenCalledOnce();
    expect(click).toHaveBeenCalledOnce();
    expect(screen.getByRole("status")).toHaveTextContent(/importar y exportar/i);
  });
});
