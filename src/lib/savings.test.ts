import { describe, expect, it } from "vitest";
import { formatMoney, isSavings, parseMoney, summarizeGoal } from "./savings";
import type { SavingsData } from "./savings";

const goal = { id: "g", name: "Nintendo Switch 2", target: 1_399_900, monthly: 250_000, createdAt: "2026-12-01T00:00:00.000Z" };

describe("parseMoney", () => {
  it("convierte pesos escritos a centavos", () => {
    expect(parseMoney("2500")).toBe(250_000);
    expect(parseMoney("13,999")).toBe(1_399_900);
    expect(parseMoney("$1,250.50")).toBe(125_050);
    expect(parseMoney(" 99.9 ")).toBe(9_990);
  });
  it("rechaza vacíos, ceros, negativos y texto", () => {
    expect(parseMoney("")).toBeNull();
    expect(parseMoney("0")).toBeNull();
    expect(parseMoney("-50")).toBeNull();
    expect(parseMoney("mucho")).toBeNull();
  });
});

describe("formatMoney", () => {
  it("muestra pesos sin centavos cuando son cerrados", () => {
    expect(formatMoney(1_399_900)).toBe("$13,999");
    expect(formatMoney(125_050)).toBe("$1,250.50");
  });
});

describe("summarizeGoal", () => {
  it("suma solo los aportes de la meta y calcula lo que falta", () => {
    const s = summarizeGoal(goal, [
      { id: "1", goalId: "g", date: "2026-12-04", amount: 250_000 },
      { id: "2", goalId: "otra", date: "2026-12-04", amount: 900_000 },
    ]);
    expect(s.saved).toBe(250_000);
    expect(s.remaining).toBe(1_149_900);
    expect(s.percent).toBe(17);
    expect(s.monthsLeft).toBe(5);
    expect(s.reached).toBe(false);
  });
  it("marca la meta alcanzada sin pasar de 100 %", () => {
    const s = summarizeGoal(goal, [{ id: "1", goalId: "g", date: "2026-12-04", amount: 1_500_000 }]);
    expect(s.reached).toBe(true);
    expect(s.remaining).toBe(0);
    expect(s.percent).toBe(100);
    expect(s.monthsLeft).toBe(0);
  });
  it("no estima meses si no hay aporte mensual", () => {
    expect(summarizeGoal({ ...goal, monthly: undefined }, []).monthsLeft).toBeNull();
  });
});

describe("isSavings", () => {
  const ok: SavingsData = { goals: [goal], deposits: [{ id: "1", goalId: "g", date: "2026-12-04", amount: 250_000 }] };
  it("acepta datos válidos", () => expect(isSavings(ok)).toBe(true));
  it("rechaza montos no enteros o negativos y formas raras", () => {
    expect(isSavings({ ...ok, deposits: [{ id: "1", goalId: "g", date: "2026-12-04", amount: 12.5 }] })).toBe(false);
    expect(isSavings({ ...ok, goals: [{ ...goal, target: -1 }] })).toBe(false);
    expect(isSavings({ goals: "x", deposits: [] })).toBe(false);
  });
});
