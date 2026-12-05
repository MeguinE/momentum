/**
 * Metas de ahorro (docs/vision.md). Los montos se guardan en centavos enteros
 * para que las sumas no acumulen errores de decimales.
 */

export interface SavingsGoal {
  id: string;
  name: string;
  /** Monto objetivo en centavos. */
  target: number;
  /** Aporte mensual planeado en centavos. Sirve para estimar cuánto falta. */
  monthly?: number;
  createdAt: string;
  /** Fecha en que se dio por cerrada. Las cerradas no aparecen en Mi día. */
  closedAt?: string;
}

export interface SavingsDeposit {
  id: string;
  goalId: string;
  /** YYYY-MM-DD en hora local. */
  date: string;
  /** Centavos. Siempre positivo. */
  amount: number;
}

export interface SavingsData {
  goals: SavingsGoal[];
  deposits: SavingsDeposit[];
}

const cents = (v: unknown) => typeof v === "number" && Number.isInteger(v) && v > 0;

export function isSavings(value: unknown): value is SavingsData {
  if (!value || typeof value !== "object") return false;
  const s = value as Record<string, unknown>;
  return Array.isArray(s.goals) && Array.isArray(s.deposits)
    && s.goals.every((g) => g && typeof g === "object" && typeof g.id === "string" && typeof g.name === "string"
      && cents(g.target) && (g.monthly === undefined || cents(g.monthly)) && typeof g.createdAt === "string"
      && (g.closedAt === undefined || typeof g.closedAt === "string"))
    && s.deposits.every((d) => d && typeof d === "object" && typeof d.id === "string" && typeof d.goalId === "string"
      && typeof d.date === "string" && cents(d.amount));
}

/** "$1,250.50" → 125050. Devuelve null si no es un monto positivo. */
export function parseMoney(text: string): number | null {
  const clean = text.replace(/[$\s,]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return null;
  const value = Math.round(Number(clean) * 100);
  return value > 0 ? value : null;
}

export function formatMoney(amount: number): string {
  const whole = amount % 100 === 0;
  return new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: whole ? 0 : 2 })
    .format(amount / 100);
}

export function summarizeGoal(goal: SavingsGoal, deposits: SavingsDeposit[]) {
  const saved = deposits.filter((d) => d.goalId === goal.id).reduce((sum, d) => sum + d.amount, 0);
  const remaining = Math.max(0, goal.target - saved);
  const reached = remaining === 0;
  const percent = reached ? 100 : Math.min(99, Math.floor((saved / goal.target) * 100));
  const monthsLeft = reached ? 0 : goal.monthly ? Math.ceil(remaining / goal.monthly) : null;
  return { saved, remaining, reached, percent, monthsLeft };
}
