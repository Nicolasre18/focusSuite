import type { Save } from "@/lib/local-workspace";
import { useState } from "react";
import { colors, priorities, states, type Project, type Status, type Task, type WorkspaceData } from "@/lib/domain/workspace";
import { dateGroups, emptyFilters, filterTasks, sorts, sortedTasks, type Sort } from "@/lib/domain/board";
import { activeTasks, dayGroup } from "@/lib/domain/planning";
import { Planner, DayPicker, type PlanningView } from "./planner";
import { Checklist, Progress } from "./checklist";
import { LabelChip } from "./labels";
import { Icon } from "./icons";
import type { Editor } from "./project-dialog";

type TaskViewsProps = {
  today: string;
  data: WorkspaceData;
  save: Save;
  open: (editor: Editor) => void;
} & ({ project: Project; planning?: never } | { planning: PlanningView; project?: never });

const calendar = new Intl.DateTimeFormat("es", { day: "numeric", month: "short", year: "numeric" });
function moment(date: string, time: string) {
  return calendar.format(new Date(date + "T12:00:00")) + (time ? " · " + time : "");
}

function TaskSummary({ task, project, data, open, showProject }: {
  task: Task; project: Project; data: WorkspaceData; open: TaskViewsProps["open"]; showProject: boolean;
}) {
  const labels = data.labels.filter((label) => task.labelIds?.includes(label.id));
  return (
    <button className="task-summary" onClick={() => open({ kind: "task", project, task })}
      aria-describedby={"details-" + task.id + (labels.length ? " tags-" + task.id : "")} aria-label={"Editar tarea " + task.title}>
      {labels.length > 0 && <span className="chips" id={"tags-" + task.id}>{labels.map((label) => <LabelChip key={label.id} label={label} />)}</span>}
      <strong>{task.title}</strong>
      <span className="task-detail" id={"details-" + task.id}>
        {showProject && <span className="project-source" style={{ color: colors[project.color] }}><Icon name={project.icon} size={14} />{project.name}</span>}
        <span className="sr-only">{task.status}</span>
        {task.description && <span className="notes">{task.description}</span>}
        {(task.priority || task.startDate || task.endDate) && <span className="task-meta">
          {task.priority && <span data-priority={task.priority}><Icon name="flag" size={15} />{task.priority}</span>}
          {task.startDate && <span><Icon name="calendar" size={15} />Inicio · {moment(task.startDate, task.startTime)}</span>}
          {task.endDate && <span><Icon name="calendar" size={15} />Fin · {moment(task.endDate, task.endTime)}</span>}
        </span>}
      </span>
    </button>
  );
}

export function TaskViews({ project, planning, today, data, open, save }: TaskViewsProps) {
  const [list, setList] = useState(false);
  const [sort, setSort] = useState<Sort>("Vencimiento");
  const [filters, setFilters] = useState(emptyFilters);
  const [expanded, setExpanded] = useState(false);
  const [selected, setSelected] = useState("");
  const [moving, setMoving] = useState(false);
  const [dragging, setDragging] = useState("");
  const [failed, setFailed] = useState<{ task: Task; status: Status }>();
  const [message, setMessage] = useState("");
  const [picking, setPicking] = useState(false);
  const [selecting, setSelecting] = useState(false);
  const [selectionError, setSelectionError] = useState("");
  const projects = data.projects.filter((item) => !item.archived);
  const active = activeTasks(data, project?.id);
  const visible = filterTasks(active, filters, today);
  const checklist = active.find((task) => task.id === selected);
  const count = [filters.priority, filters.label, filters.due].filter(Boolean).length;

  async function move(task: Task, status: Status) {
    if (moving || status === task.status) return;
    setMoving(true);
    setFailed(undefined);
    setMessage("");
    try {
      await save({ type: "move", id: task.id, status, at: new Date().toISOString() });
      setMessage(task.title + " pasó a " + status);
      requestAnimationFrame(() => document.getElementById("state-" + task.id)?.focus());
    } catch {
      setFailed({ task, status });
    } finally { setMoving(false); }
  }

  function endDrag() {
    setDragging("");
  }

  async function choose(task: Task) {
    if (selecting) return;
    setSelecting(true);
    setSelectionError("");
    try {
      const remove = task.selectedDay === today;
      await save({ type: "select-day", id: task.id, day: remove ? null : today });
      setPicking(false);
      setMessage(task.title + (remove ? " se quitó de Mi día" : " se añadió a Mi día"));
    } catch {
      setSelectionError("No se pudo actualizar Mi día. Vuelve a intentarlo o recarga las tareas.");
    } finally { setSelecting(false); }
  }

  function card(task: Task) {
    const owner = project ?? projects.find((item) => item.id === task.projectId);
    if (!owner) return null;
    const group = dayGroup(task, today);
    const manual = group === "Añadidas manualmente";
    const action = manual ? "Quitar de Mi día" : "Añadir a Mi día";
    return (
      <li key={task.id} className="task-card" data-status={task.status}
        draggable={!!project && !list && !moving} data-dragging={dragging === task.id}
        onDragStart={(event) => {
          event.dataTransfer.effectAllowed = "move";
          event.dataTransfer.setData("text/plain", task.id);
          setDragging(task.id);
        }} onDragEnd={endDrag}>
        <TaskSummary task={task} project={owner} showProject={!!planning} data={data} open={open} />
        <div className="card-actions">
          <select id={"state-" + task.id} aria-label={"Estado de " + task.title}
            disabled={moving} value={task.status} onChange={(event) => move(task, event.target.value as Status)}>
            {states.map((status) => <option key={status}>{status}</option>)}
          </select>
          <button className="steps-link" aria-describedby={task.checklist?.length ? "progress-" + task.id : undefined}
            aria-label={"Subtareas de " + task.title}
            onClick={() => setSelected(task.id)}>
            <span id={"progress-" + task.id}><Progress task={task} /></span>
          </button>
          {task.status !== "Hecha" && (!group || manual) && (
            <button className="square day-toggle" title={action} aria-label={action + " · " + task.title}
              aria-pressed={manual} disabled={selecting} onClick={() => choose(task)}>
              <Icon name="sun" size={17} />
            </button>
          )}
          <button className="square" title="Archivar tarea" aria-label={"Archivar tarea " + task.title}
            onClick={() => open({ kind: "archive", project: owner, task })}><Icon name="archive" size={17} /></button>
        </div>
      </li>
    );
  }

  return (
    <div className="project-board" data-view={planning}>
      <div className="board-bar">
        {project && <div className="view-switch" role="group" aria-label="Vista del proyecto">
          <button aria-pressed={!list} onClick={() => setList(false)}><Icon name="board" size={17} />Kanban</button>
          <button aria-pressed={list} onClick={() => setList(true)}><Icon name="list" size={18} />Lista</button>
        </div>}
        <label className="task-search">
          <Icon name="search" size={18} />
          <input type="search" aria-label="Buscar tareas" placeholder="Buscar tareas…" value={filters.title}
            onChange={(event) => setFilters({ ...filters, title: event.target.value })} />
        </label>
        <button className="neutral filter-toggle" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          <Icon name="filter" size={17} />Filtros{count > 0 && <span>{count}</span>}
        </button>
        {project && <button className="primary" onClick={() => open({ kind: "task", project })}>
          <Icon name="plus" size={18} />Nueva tarea
        </button>}
        {planning === "mi-dia" && <button className="primary" onClick={() => { setSelectionError(""); setPicking(true); }}>
          <Icon name="plus" size={18} />Añadir a Mi día
        </button>}
      </div>
      {expanded && <div className="board-filters">
        <label>Prioridad<select value={filters.priority} onChange={(e) => setFilters({ ...filters, priority: e.target.value })}>
          <option value="">Todas</option>
          {priorities.map((name) => <option key={name}>{name}</option>)}
        </select></label>
        <label>Etiqueta<select value={filters.label} onChange={(e) => setFilters({ ...filters, label: e.target.value })}>
          <option value="">Todas</option>
          {data.labels.map((label) => <option key={label.id} value={label.id}>{label.name}</option>)}
        </select></label>
        <label>Vencimiento<select value={filters.due} onChange={(e) => setFilters({ ...filters, due: e.target.value })}>
          <option value="">Todas las fechas</option>
          {dateGroups.map((name) => <option key={name}>{name}</option>)}
        </select></label>
      </div>}
      {(count > 0 || filters.title || list) && <div className="board-results">
        {project && <span role="status">{visible.length} de {active.length} tareas</span>}
        {(count > 0 || filters.title) && <button onClick={() => setFilters(emptyFilters)}>Limpiar filtros</button>}
        {list && <label>Ordenar por <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
          {sorts.map((key) => <option key={key}>{key}</option>)}
        </select></label>}
      </div>}
      <span className="sr-only" role="status">{message}</span>
      {failed && <div className="board-error" role="alert">
        No se pudo mover «{failed.task.title}» a {failed.status}.
        <button onClick={() => move(failed.task, failed.status)}>Reintentar</button>
      </div>}
      {picking && <DayPicker today={today} tasks={active} projects={projects} choose={choose}
        busy={selecting} error={selectionError} close={() => { setPicking(false); setSelectionError(""); }} />}
      {!picking && selectionError && <p role="alert" className="board-error">{selectionError}</p>}
      {project && !visible.length && <p className="board-empty" role="status">
        {active.length ? "No hay coincidencias con estos filtros." : "Este proyecto aún no tiene tareas. Elige «Nueva tarea» para empezar."}
      </p>}
      {planning ? (
        <Planner view={planning} today={today} projects={projects} tasks={visible} card={card}
          filtered={!!count || !!filters.title.trim()} />
      ) : list ? (
        <ul className="compact-list">{sortedTasks(visible, sort).map(card)}</ul>
      ) : (
        <Lanes visible={visible} dragging={dragging} endDrag={endDrag} move={move} card={card} />
      )}
      {checklist && <Checklist task={checklist} save={save} close={() => setSelected("")} />}
    </div>
  );
}

function Lanes({ visible, dragging, endDrag, move, card }: {
  visible: Task[]; dragging: string; endDrag: () => void;
  move: (task: Task, status: Status) => void; card: (task: Task) => React.ReactNode;
}) {
  const [over, setOver] = useState<Status>();
  return (
    <div className="lanes">
      {states.map((status, index) => {
        const tasks = visible.filter((task) => task.status === status);
        return (
          <section key={status} className="lane" aria-labelledby={"lane-" + index} data-status={status}
            data-over={!!dragging && over === status}
            onDragOver={(event) => {
              if (!dragging) return;
              event.preventDefault();
              event.dataTransfer.dropEffect = "move";
              setOver(status);
            }}
            onDragLeave={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(undefined);
            }}
            onDrop={(event) => {
              event.preventDefault();
              const task = visible.find((item) => item.id === dragging);
              setOver(undefined);
              endDrag();
              if (task) void move(task, status);
            }}>
            <header><h2 id={"lane-" + index}><i aria-hidden="true" />{status}</h2><span>{tasks.length}</span></header>
            <ul>{tasks.map(card)}</ul>
            {!tasks.length && <div className="lane-empty">{dragging ? "Soltar aquí" : "Sin tareas"}</div>}
          </section>
        );
      })}
    </div>
  );
}
