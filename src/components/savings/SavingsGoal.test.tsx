import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { $habitData } from "../../lib/stores/habitsStore";
import { createEmptyData, loadData } from "../../lib/storage/storage";
import SavingsGoal from "./SavingsGoal";

beforeEach(() => { localStorage.clear(); $habitData.set(createEmptyData()); });
afterEach(cleanup);

function createGoal() {
  render(<SavingsGoal />);
  fireEvent.change(screen.getByLabelText(/para qué ahorras/i), { target: { value: "Nintendo Switch 2" } });
  fireEvent.change(screen.getByLabelText(/cuánto cuesta/i), { target: { value: "13,999" } });
  fireEvent.change(screen.getByLabelText(/cuánto apartas al mes/i), { target: { value: "2500" } });
  fireEvent.click(screen.getByRole("button", { name: /crear meta/i }));
}

describe("SavingsGoal", () => {
  it("no crea la meta sin monto válido", () => {
    render(<SavingsGoal />);
    fireEvent.change(screen.getByLabelText(/para qué ahorras/i), { target: { value: "Moto" } });
    fireEvent.change(screen.getByLabelText(/cuánto cuesta/i), { target: { value: "mucho" } });
    fireEvent.click(screen.getByRole("button", { name: /crear meta/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(/cuánto cuesta/i);
    expect(loadData().savings).toBeUndefined();
  });

  it("crea la meta y muestra lo que falta con la estimación de meses", () => {
    createGoal();
    expect(screen.getByRole("heading", { name: "Nintendo Switch 2" })).toBeInTheDocument();
    expect(screen.getByText(/faltan/i)).toHaveTextContent("Faltan $13,999 · unos 6 meses a $2,500 al mes");
  });

  it("registra el aporte mensual en un toque y permite deshacerlo", () => {
    createGoal();
    fireEvent.click(screen.getByRole("button", { name: "Aparté $2,500" }));
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "17");
    expect(screen.getByRole("status")).toHaveTextContent("Apartaste $2,500");
    fireEvent.click(screen.getByRole("button", { name: /deshacer/i }));
    expect(loadData().savings?.deposits).toEqual([]);
  });

  it("acepta otro monto y lo muestra en el historial", () => {
    createGoal();
    fireEvent.click(screen.getByRole("button", { name: /otro monto/i }));
    fireEvent.change(screen.getByLabelText(/monto que apartaste/i), { target: { value: "1000" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
    expect(screen.getByRole("heading", { name: /tus aportes/i })).toBeInTheDocument();
    expect(screen.getAllByText("$1,000").length).toBeGreaterThan(0);
  });

  it("celebra la meta alcanzada y deja empezar otra", () => {
    createGoal();
    fireEvent.click(screen.getByRole("button", { name: /otro monto/i }));
    fireEvent.change(screen.getByLabelText(/monto que apartaste/i), { target: { value: "14000" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
    expect(screen.getByText(/llegaste a tu meta/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /cerrar meta y empezar otra/i }));
    expect(screen.getByRole("heading", { name: /crea tu meta de ahorro/i })).toBeInTheDocument();
  });
});
