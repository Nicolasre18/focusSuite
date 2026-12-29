import { useEffect, useRef, useState } from "react";
import { colors, type Project, type Task } from "@/lib/domain/workspace";
import { sortedTasks } from "@/lib/domain/board";
import { agenda, civil, dayGroup, dayGroups, dayOptions, nextDate } from "@/lib/domain/planning";
import { Agenda, type AgendaProps } from "./agenda";
import { Calendar } from "./calendar";
import { Icon } from "./icons";

export type PlanningView = "mi-dia" | "proximas" | "calendario";

export function DayPicker({ tasks, projects, today, choose, close, busy, error }: {
  tasks: Task[]; projects: Project[]; today: string;
  choose: (task: Task) => void; close: () => void; busy: boolean; error: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  useEffect(() => { dialog.current?.showModal(); }, []);
  const { candidates, options } = dayOptions(tasks, today, query);
  return (
    <dialog className="popup editor day-picker" ref={dialog} onClose={close}
      onCancel={(event) => { if (busy) event.preventDefault(); }} aria-labelledby="pick-title">
      <h2 id="pick-title">Añadir a Mi día</h2>
      <p>Elige una tarea para hoy. Sus fechas se conservarán.</p>
      {candidates.length > 0 && <input type="search" aria-label="Buscar para añadir" placeholder="Buscar por título"
        value={query} onChange={(event) => setQuery(event.target.value)} />}
      {error && <p role="alert">{error}</p>}
      {!options.length && <p role="status">{candidates.length ? "No hay tareas con ese título." :
        "No quedan tareas abiertas fuera de Mi día. Puedes crear una desde un proyecto."}</p>}
      <ul>
        {sortedTasks(options, "Vencimiento").map((task) => {
          const project = projects.find((p) => p.id === task.projectId);
          if (!project) return null;
          return (
            <li key={task.id}>
              <button disabled={busy} onClick={() => choose(task)}>
                <span style={{ color: colors[project.color] }}><Icon name={project.icon} size={18} /></span>
                <span><strong>{task.title}</strong><small>{project.name} · {task.endDate ? "Vence el " +
                  civil(task.endDate).toLocaleDateString("es") : "Sin vencimiento"}</small></span>
                <Icon name="plus" size={18} />
              </button>
            </li>
          );
        })}
      </ul>
      <div className="actions"><button disabled={busy} onClick={() => dialog.current?.close()}>Cancelar</button></div>
    </dialog>
  );
}

export function Planner(props: AgendaProps & { view: PlanningView }) {
  const { view, tasks, today, card, filtered } = props;
  if (view === "calendario") return <Calendar {...props} />;
  if (view === "proximas") return (
    <Agenda rows={agenda(tasks, (task) => nextDate(task, today))} card={card} filtered={filtered}
      empty="No hay tareas próximas. Asigna una fecha futura de inicio o finalización desde tu proyecto." />
  );
  const groups = dayGroups.map((name) => ({
    name, rows: sortedTasks(tasks.filter((task) => dayGroup(task, today) === name), "Vencimiento"),
  })).filter(({ rows }) => rows.length);
  return groups.length ? (
    <div className="agenda">
      {groups.map(({ name, rows }) => (
        <section key={name} aria-label={name} data-group={name}>
          <h2>{name}<span>{rows.length}</span></h2>
          <ul className="compact-list">{rows.map(card)}</ul>
        </section>
      ))}
    </div>
  ) : (
    <p className="board-empty" role="status">
      {filtered ? "No hay coincidencias con estos filtros." : "Tu día está despejado. Añade una tarea de tus proyectos para trabajar en ella hoy."}
    </p>
  );
}
