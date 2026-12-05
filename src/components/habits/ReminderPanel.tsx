import { useStore } from "@nanostores/react";
import { BellRing, CalendarPlus } from "lucide-react";
import { useState } from "react";
import { $habitData } from "../../lib/stores/habitsStore";
import { buildCalendar, describeNext, describeReminder, isReminder, nextOccurrence } from "../../lib/reminders";
import type { Habit, HabitReminder } from "../../lib/types";

type WithReminder = Habit & { reminder: HabitReminder };

/**
 * Lista los avisos configurados y los exporta como archivo de calendario.
 * El calendario es quien notifica: Momentum no tiene servidor de push.
 */
export default function ReminderPanel({ now }: { now?: Date }) {
  const data = useStore($habitData);
  const [downloaded, setDownloaded] = useState(false);
  const at = now ?? new Date();
  const habits = data.habits
    .filter((h): h is WithReminder => !h.archived && isReminder(h.reminder))
    .map((habit) => ({ habit, next: nextOccurrence(habit.reminder, at) }))
    .sort((a, b) => a.next.getTime() - b.next.getTime());

  function download() {
    const ics = buildCalendar(habits.map(({ habit }) => habit), { appUrl: `${location.origin}/`, now: at });
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "momentum-recordatorios.ics";
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setDownloaded(true);
  }

  return (
    <section className="glass reminder-panel" aria-labelledby="reminder-panel-title">
      <div className="reminder-panel-head">
        <div>
          <h2 id="reminder-panel-title">Recordatorios</h2>
          <p>Tu calendario te avisa a la hora, aunque Momentum esté cerrado.</p>
        </div>
        <button type="button" className="reminder-export" onClick={download} disabled={!habits.length}>
          <CalendarPlus size={17} aria-hidden="true" /> Agregar a mi calendario
        </button>
      </div>

      {habits.length === 0 ? (
        <p className="reminder-empty">Activa “Avisarme a una hora” al editar un hábito y aparecerá aquí.</p>
      ) : (
        <ul className="reminder-list">
          {habits.map(({ habit, next }) => (
            <li key={habit.id}>
              <BellRing size={15} aria-hidden="true" />
              <span className="reminder-name">{habit.name}</span>
              <span className="reminder-rule">{describeReminder(habit.reminder)}</span>
              <span className="reminder-next">Próximo: {describeNext(next, at)}</span>
            </li>
          ))}
        </ul>
      )}

      {downloaded && (
        <div role="status" className="reminder-steps">
          <p><strong>Listo. Ahora impórtalo una vez:</strong></p>
          <ol>
            <li>En la laptop abre Google Calendar, ve a <em>Configuración › Importar y exportar</em> e importa <code>momentum-recordatorios.ics</code>.</li>
            <li>Se sincroniza solo con tu celular. Revisa que el calendario tenga notificaciones activadas.</li>
            <li>Si cambias un aviso, vuelve a descargarlo e impórtalo.</li>
          </ol>
        </div>
      )}
    </section>
  );
}
