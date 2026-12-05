import { beforeEach, describe, expect, it } from "vitest";
import { createEmptyData, loadData } from "../storage/storage";
import { $habitData, addSavingsDeposit, createSavingsGoal, removeSavingsDeposit, updateSavingsGoal } from "./habitsStore";

beforeEach(() => { localStorage.clear(); $habitData.set(createEmptyData()); });

describe("savings store", () => {
  it("crea una meta, registra aportes, los deshace y lo guarda", () => {
    const goal = createSavingsGoal({ name: "  Nintendo Switch 2 ", target: 1_399_900, monthly: 250_000 });
    expect(goal.name).toBe("Nintendo Switch 2");
    const d = addSavingsDeposit(goal.id, 250_000, "2026-12-04");
    addSavingsDeposit(goal.id, 100_000, "2026-12-05");
    expect(loadData().savings?.deposits).toHaveLength(2);
    removeSavingsDeposit(d.id);
    expect(loadData().savings?.deposits.map(x => x.amount)).toEqual([100_000]);
  });
  it("edita y cierra una meta sin tocar hábitos ni registros", () => {
    $habitData.set({ ...createEmptyData(), habits: [{ id: "h", name: "Leer", unit: "boolean", color: "progress", createdAt: "2026-01-01", archived: false }], logs: [{ habitId: "h", date: "2026-12-01", value: 1 }] });
    const goal = createSavingsGoal({ name: "Moto", target: 3_000_000 });
    updateSavingsGoal(goal.id, { monthly: 350_000, closedAt: "2026-12-30T00:00:00.000Z" });
    const saved = loadData();
    expect(saved.savings?.goals[0]).toMatchObject({ monthly: 350_000, closedAt: "2026-12-30T00:00:00.000Z" });
    expect(saved.habits).toHaveLength(1);
    expect(saved.logs).toHaveLength(1);
  });
});
