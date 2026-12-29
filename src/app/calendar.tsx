import { useRef, useState } from "react";
import { colors } from "@/lib/domain/workspace";
import { calendarTasks, civil, daysIn, offset, overlaps, period, scales, timeOn, type Scale } from "@/lib/domain/planning";
import { Agenda, type AgendaProps } from "./agenda";
import { Icon } from "./icons";

const fullDate = new Intl.DateTimeFormat("es", { day: "numeric", month: "long", year: "numeric" });
const month = new Intl.DateTimeFormat("es", { month: "long", year: "numeric" });
const weekday = new Intl.DateTimeFormat("es", { weekday: "short" });
const weekdays = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

export function Calendar({ tasks, projects, today, card, filtered }: AgendaProps) {
  const [scale, setScale] = useState<Scale>("Mes");
  const [anchor, setAnchor] = useState("");
  const [projectId, setProjectId] = useState("");
  const range = period(anchor || today, scale);
  const days = daysIn(range);
  const heading = useRef<HTMLHeadingElement>(null);
  const { scoped, groups } = calendarTasks(tasks, range, projectId);
  const start = civil(range.start);
  const firstColumn = (start.getDay() + 6) % 7 + 1;
  const title = scale === "Mes" ? month.format(start) :
    fullDate.formatRange(start, civil(range.end));

  return (
    <div className="calendar">
      <div className="period-nav">
        <button className="square" aria-label="Periodo anterior" disabled={range.start <= "0001-01-01"}
          onClick={() => setAnchor(offset(range.start, -1))}><Icon name="right" size={18} /></button>
        <h2 ref={heading} tabIndex={-1} aria-live="polite">{title}</h2>
        <button className="square" aria-label="Periodo siguiente" disabled={range.end >= "9999-12-31"}
          onClick={() => setAnchor(offset(range.end, 1))}><Icon name="right" size={18} /></button>
        <button className="neutral" onClick={() => setAnchor("")}>Hoy</button>
        <div className="view-switch" role="group" aria-label="Escala del calendario">
          {scales.map((name) => (
            <button key={name} aria-pressed={scale === name} onClick={() => setScale(name)}>{name}</button>
          ))}
        </div>
      </div>
      <label className="calendar-scope">Proyecto
        <select value={projectId} onChange={(event) => setProjectId(event.target.value)}>
          <option value="">Todos los proyectos</option>
          {projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
        </select>
      </label>
      {scale !== "Día" && (
        <div className="date-grid" data-scale={scale}>
          {scale === "Mes" && weekdays.map((name) => <span key={name} aria-hidden="true">{name}</span>)}
          {days.map((date, index) => {
            const day = civil(date);
            const entries = scoped.filter((task) => overlaps(task, date));
            return (
              <button key={date} style={!index ? { gridColumnStart: firstColumn } : undefined}
                aria-current={date === today ? "date" : undefined}
                aria-label={fullDate.format(day) + " · " + entries.length + (entries.length === 1 ? " tarea" : " tareas")}
                onClick={() => {
                  setAnchor(date);
                  setScale("Día");
                  requestAnimationFrame(() => heading.current?.focus());
                }}>
                {scale === "Semana" && <span className="weekday">{weekday.format(day)}</span>}
                <time dateTime={date}>{day.getDate()}</time>
                <span className="date-entries">
                  {entries.slice(0, 2).map((entry) => {
                    const project = projects.find((item) => item.id === entry.projectId);
                    if (!project) return null;
                    const time = timeOn(entry, date);
                    return <span className="date-entry" key={entry.id} style={{ color: colors[project.color] }}
                      title={project.name + " · " + entry.title}>
                      {time && <b>{time} </b>}{entry.title}
                    </span>;
                  })}
                  {entries.length > 2 && <small>+{entries.length - 2}</small>}
                </span>
              </button>
            );
          })}
        </div>
      )}
      <Agenda rows={groups} card={card} filtered={filtered} empty="No hay tareas programadas en este periodo." />
    </div>
  );
}
