import { useStore } from "@nanostores/react";
import { useId, useRef, useState, type FormEvent } from "react";
import { Check, PiggyBank, Plus, Trash2, Undo2 } from "lucide-react";
import { $habitData, $saveError, addSavingsDeposit, createSavingsGoal, removeSavingsDeposit, updateSavingsGoal } from "../../lib/stores/habitsStore";
import { formatMoney, parseMoney, summarizeGoal, type SavingsGoal as Goal } from "../../lib/savings";
import { formatDateKey } from "../../lib/utils/streak";
import { useToday } from "../../lib/hooks/useToday";

/**
 * Meta de ahorro activa: cuánto llevas, cuánto falta y un aporte en un toque.
 * `compact` es la versión de Mi día; la completa incluye el historial.
 */
export default function SavingsGoal({ compact = false }: { compact?: boolean }) {
  const data = useStore($habitData);
  const goal = data.savings?.goals.find((g) => !g.closedAt);
  if (!goal) return <NewGoal />;
  return <ActiveGoal key={goal.id} goal={goal} compact={compact} />;
}

function NewGoal() {
  const ids = { name: useId(), target: useId(), monthly: useId() };
  const nameInput = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");
  const [monthly, setMonthly] = useState("");
  const [error, setError] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amount = parseMoney(target);
    const perMonth = monthly.trim() ? parseMoney(monthly) : undefined;
    if (!name.trim()) { setError("Escribe para qué ahorras."); nameInput.current?.focus(); return; }
    if (!amount) { setError("Escribe cuánto cuesta, por ejemplo 13999."); return; }
    if (perMonth === null) { setError("El aporte mensual debe ser un monto mayor que cero."); return; }
    createSavingsGoal({ name, target: amount, monthly: perMonth });
  }

  return (
    <form className="glass savings-card savings-new" onSubmit={submit} noValidate aria-labelledby={`${ids.name}-title`}>
      <div className="savings-head">
        <span className="savings-icon"><PiggyBank size={20} aria-hidden="true" /></span>
        <div><h3 id={`${ids.name}-title`}>Crea tu meta de ahorro</h3><p>Una meta a la vez. Momentum te dice cuánto llevas y cuánto falta.</p></div>
      </div>
      <div className="savings-fields">
        <label htmlFor={ids.name}>¿Para qué ahorras?<input ref={nameInput} id={ids.name} value={name} onChange={(e) => { setName(e.target.value); setError(""); }} placeholder="Nintendo Switch 2" /></label>
        <label htmlFor={ids.target}>¿Cuánto cuesta?<input id={ids.target} inputMode="decimal" value={target} onChange={(e) => { setTarget(e.target.value); setError(""); }} placeholder="$13,999" /></label>
        <label htmlFor={ids.monthly}>¿Cuánto apartas al mes? <small>(opcional)</small><input id={ids.monthly} inputMode="decimal" value={monthly} onChange={(e) => { setMonthly(e.target.value); setError(""); }} placeholder="$2,500" /></label>
      </div>
      {error && <p role="alert" className="form-hint">{error}</p>}
      <button type="submit" className="savings-primary"><Plus size={16} aria-hidden="true" /> Crear meta</button>
    </form>
  );
}

function ActiveGoal({ goal, compact }: { goal: Goal; compact: boolean }) {
  const data = useStore($habitData);
  const saveError = useStore($saveError);
  const today = formatDateKey(useToday());
  const deposits = (data.savings?.deposits ?? []).filter((d) => d.goalId === goal.id).sort((a, b) => b.date.localeCompare(a.date));
  const s = summarizeGoal(goal, deposits);
  const amountId = useId();
  const [custom, setCustom] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [last, setLast] = useState<{ id: string; amount: number } | null>(null);

  function deposit(amount: number) {
    const d = addSavingsDeposit(goal.id, amount, today);
    setLast({ id: d.id, amount });
    setCustom(null);
    setError("");
  }
  function submitCustom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amount = parseMoney(custom ?? "");
    if (!amount) { setError("Escribe un monto mayor que cero."); return; }
    deposit(amount);
  }
  const undoable = last && deposits.some((d) => d.id === last.id);

  return (
    <section className="glass savings-card" aria-labelledby={`${amountId}-title`}>
      <div className="savings-head">
        <span className="savings-icon"><PiggyBank size={20} aria-hidden="true" /></span>
        <div><h3 id={`${amountId}-title`}>{goal.name}</h3><p>{formatMoney(goal.target)}{goal.monthly ? ` · ${formatMoney(goal.monthly)} al mes` : ""}</p></div>
      </div>

      <p className="savings-amount"><strong>{formatMoney(s.saved)}</strong> <span>de {formatMoney(goal.target)}</span></p>
      <div className="habit-meter savings-meter" role="progressbar" aria-label={`Avance de ${goal.name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={s.percent} aria-valuetext={`${s.percent} %, ${formatMoney(s.saved)} de ${formatMoney(goal.target)}`}><span style={{ width: `${s.percent}%` }} /></div>
      <p className="savings-status">
        {s.reached ? <>Llegaste a tu meta. Ya puedes comprar {goal.name}.</>
          : <>Faltan <strong>{formatMoney(s.remaining)}</strong>{s.monthsLeft !== null && goal.monthly ? <> · {s.monthsLeft === 1 ? "un mes más" : `unos ${s.monthsLeft} meses`} a {formatMoney(goal.monthly)} al mes</> : null}</>}
      </p>

      {saveError ? <p role="alert" className="savings-feedback">No se pudo guardar. Exporta un respaldo desde Ajustes.</p>
        : undoable && <div className="savings-feedback" role="status"><span><Check size={15} aria-hidden="true" /> Apartaste {formatMoney(last.amount)}</span><button type="button" onClick={() => { removeSavingsDeposit(last.id); setLast(null); }}><Undo2 size={15} aria-hidden="true" /> Deshacer</button></div>}

      {s.reached ? (
        <button type="button" className="savings-primary" onClick={() => updateSavingsGoal(goal.id, { closedAt: new Date().toISOString() })}><Check size={16} aria-hidden="true" /> Cerrar meta y empezar otra</button>
      ) : custom === null ? (
        <div className="savings-actions">
          {goal.monthly && <button type="button" className="savings-primary" onClick={() => deposit(goal.monthly!)}>Aparté {formatMoney(goal.monthly)}</button>}
          <button type="button" className="savings-secondary" onClick={() => { setCustom(""); setError(""); }}>{goal.monthly ? "Otro monto" : "Registrar aporte"}</button>
        </div>
      ) : (
        <form className="savings-custom" onSubmit={submitCustom} noValidate>
          <label htmlFor={amountId}>Monto que apartaste</label>
          <div><input id={amountId} autoFocus inputMode="decimal" value={custom} onChange={(e) => { setCustom(e.target.value); setError(""); }} placeholder="$500" aria-invalid={!!error} />
            <button type="submit" className="savings-primary">Guardar</button>
            <button type="button" className="savings-secondary" onClick={() => setCustom(null)}>Cancelar</button></div>
          {error && <p role="alert" className="form-hint">{error}</p>}
        </form>
      )}

      {!compact && deposits.length > 0 && (
        <div className="savings-history">
          <h4>Tus aportes</h4>
          <ul>{deposits.map((d) => (
            <li key={d.id}><span>{formatDay(d.date)}</span><strong>{formatMoney(d.amount)}</strong>
              <button type="button" aria-label={`Quitar aporte de ${formatMoney(d.amount)} del ${formatDay(d.date)}`} onClick={() => { if (window.confirm(`¿Quitar el aporte de ${formatMoney(d.amount)}?`)) removeSavingsDeposit(d.id); }}><Trash2 size={15} aria-hidden="true" /></button></li>
          ))}</ul>
        </div>
      )}
      {compact && <a className="text-link savings-more" href="/savings">Ver aportes y editar ↗</a>}
      {!compact && <EditGoal goal={goal} />}
    </section>
  );
}

function EditGoal({ goal }: { goal: Goal }) {
  const ids = { target: useId(), monthly: useId() };
  const [target, setTarget] = useState(String(goal.target / 100));
  const [monthly, setMonthly] = useState(goal.monthly ? String(goal.monthly / 100) : "");
  const [message, setMessage] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amount = parseMoney(target);
    const perMonth = monthly.trim() ? parseMoney(monthly) : undefined;
    if (!amount || perMonth === null) { setMessage("Revisa los montos: deben ser mayores que cero."); return; }
    updateSavingsGoal(goal.id, { target: amount, monthly: perMonth });
    setMessage("Meta actualizada.");
  }
  return (
    <details className="savings-edit"><summary>Editar meta</summary>
      <form onSubmit={submit} noValidate className="savings-fields">
        <label htmlFor={ids.target}>Monto objetivo<input id={ids.target} inputMode="decimal" value={target} onChange={(e) => { setTarget(e.target.value); setMessage(""); }} /></label>
        <label htmlFor={ids.monthly}>Aporte mensual<input id={ids.monthly} inputMode="decimal" value={monthly} onChange={(e) => { setMonthly(e.target.value); setMessage(""); }} /></label>
        <button type="submit" className="savings-secondary">Guardar cambios</button>
        {message && <p role="status" className="form-hint">{message}</p>}
      </form>
    </details>
  );
}

function formatDay(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("es-MX", { day: "numeric", month: "short", year: "numeric" }).replace(/\./g, "");
}
