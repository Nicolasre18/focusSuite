import { useEffect, useRef, useState } from "react";
import {
  colors, priorities, symbols, InvalidChange,
  type Label, type Change, type Project, type ProjectFields, type Task, type TaskFields,
} from "@/lib/domain/workspace";
import { Icon } from "./icons";

export type Editor =
  | { kind: "project"; project?: Project }
  | { kind: "task"; project: Project; task?: Task }
  | { kind: "archive"; project: Project; task?: Task };

export function ColorChoices({ selected = "Violeta" }: { selected?: Label["color"] }) {
  return (
    <fieldset className="choices">
      <legend>Color</legend>
      {Object.entries(colors).map(([name, color]) => (
        <label key={name} title={name}>
          <input type="radio" name="color" value={name} aria-label={name}
            defaultChecked={name === selected} />
          <span className="swatch" style={{ background: color }}><Icon name="check" /></span>
        </label>
      ))}
    </fieldset>
  );
}

function ProjectInputs({ project }: { project?: Project }) {
  return (
    <>
      <label htmlFor="project-name">Nombre del proyecto</label>
      <input id="project-name" name="name" autoComplete="off" required
        placeholder="Ej. Universidad" defaultValue={project?.name} />
      <label htmlFor="description">Descripción <small>Opcional</small></label>
      <textarea id="description" name="description" rows={2} defaultValue={project?.description} />
      <ColorChoices selected={project?.color} />
      <fieldset className="choices">
        <legend>Icono</legend>
        {Object.entries(symbols).map(([key, name]) => (
          <label key={key} title={name}>
            <input type="radio" name="icon" value={key} aria-label={name}
              defaultChecked={key === (project?.icon ?? "folder")} />
            <span><Icon name={key as keyof typeof symbols} /></span>
          </label>
        ))}
      </fieldset>
    </>
  );
}

function TaskInputs({ task, labels }: { task?: Task; labels: Label[] }) {
  return (
    <>
      <label htmlFor="task-title">Título <small>Máximo 200 caracteres</small></label>
      <input name="title" id="task-title" required autoComplete="off" defaultValue={task?.title}
        placeholder="¿Qué necesitas hacer?" />
      <label htmlFor="description">Descripción <small>Opcional</small></label>
      <textarea id="description" name="description" rows={2} defaultValue={task?.description} />
      <label htmlFor="priority">Prioridad</label>
      <select id="priority" name="priority" defaultValue={task?.priority ?? ""}>
        <option value="">Sin prioridad</option>
        {priorities.map((name) => <option key={name}>{name}</option>)}
      </select>
      {labels.length > 0 ? (
        <fieldset className="label-options">
          <legend>Etiquetas</legend>
          {labels.map((label) => (
            <label key={label.id}>
              <input type="checkbox" name="labelIds" value={label.id} defaultChecked={task?.labelIds?.includes(label.id)} />
              <span style={{ color: colors[label.color] }}>{label.name}</span>
            </label>
          ))}
        </fieldset>
      ) : <p>Crea etiquetas en la sección Etiquetas para usarlas en tus tareas.</p>}
      {(["start", "end"] as const).map((field) => {
        const label = field === "start" ? "inicio" : "finalización";
        return (
          <fieldset className="schedule" key={field}>
            <legend>{field === "start" ? "Inicio" : "Finalización"} <small>Opcional</small></legend>
            <input type="date" aria-label={"Fecha de " + label} name={field + "Date"}
              defaultValue={task?.[`${field}Date`]} />
            <input type="time" aria-label={"Hora de " + label} name={field + "Time"}
              defaultValue={task?.[`${field}Time`]} />
          </fieldset>
        );
      })}
    </>
  );
}

function toChange(editor: Editor, form: HTMLFormElement): Change {
  const data = new FormData(form);
  const values = Object.fromEntries(data);
  if (editor.kind === "project") {
    return { type: "project", id: editor.project?.id, fields: values as ProjectFields };
  }
  if (editor.kind === "task") {
    const field = (name: keyof TaskFields) => String(data.get(name) ?? "");
    const fields: TaskFields = {
      title: field("title"), description: field("description"), priority: field("priority") as TaskFields["priority"],
      startDate: field("startDate"), startTime: field("startTime"), endDate: field("endDate"), endTime: field("endTime"),
      labelIds: data.getAll("labelIds").map(String),
    };
    return { type: "task", projectId: editor.project.id, id: editor.task?.id, fields };
  }
  const item = editor.task ?? editor.project;
  return { type: editor.task ? "archive-task" : "archive-project", id: item.id, archived: !item.archived };
}

export function EditDialog({ editor, close, save, labels, account }: {
  account: boolean;
  labels: Label[];
  editor: Editor;
  close: () => void;
  save: (change: Change) => Promise<unknown>;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState("");
  const [invalidField, setInvalidField] = useState<string>();
  useEffect(() => {
    if (!invalidField) return;
    const field = ref.current?.querySelector<HTMLElement>(`[name="${invalidField}"]`);
    field?.setAttribute("aria-invalid", "true");
    field?.setAttribute("aria-describedby", "input-error");
    field?.focus();
    return () => {
      field?.removeAttribute("aria-invalid");
      field?.removeAttribute("aria-describedby");
    };
  }, [invalidField]);

  const [saving, setSaving] = useState(false);
  useEffect(() => { ref.current?.showModal(); }, []);

  const archive = editor.kind === "archive";
  const task = editor.kind !== "project" && !!editor.task;
  const item = editor.kind === "project" ? editor.project : editor.task;
  const action = archive && (editor.task ?? editor.project).archived ? "Restaurar" : "Archivar";
  const subject = editor.kind === "task" || task ? "tarea" : "proyecto";
  const title = archive ? action + " " + subject : item ? "Editar " + subject :
    editor.kind === "task" ? "Nueva tarea" : "Nuevo proyecto";

  return (
    <dialog className="popup editor" ref={ref} aria-labelledby="editor-title"
      onCancel={(event) => { if (saving) event.preventDefault(); }}
      onClose={close}>
      <form onSubmit={async (event) => {
        event.preventDefault();
        if (saving) return;
        const form = event.currentTarget;
        const change = toChange(editor, form);
        setInvalidField(undefined);
        setSaving(true);
        setError("");
        try {
          await save(change);
          ref.current?.close();
        } catch (cause) {
          if (cause instanceof InvalidChange) {
            setError(cause.message);
            setInvalidField(cause.field);
          } else {
            setError("No se guardó el cambio. Comprueba el espacio y los permisos del navegador y vuelve a intentarlo.");
          }
        } finally {
          setSaving(false);
        }
      }} onChange={() => { setError(""); setInvalidField(undefined); }}>
        <h2 id="editor-title">{title}</h2>
        <fieldset disabled={saving}>
          {editor.kind === "project" && <ProjectInputs project={editor.project} />}
          {editor.kind === "task" && <TaskInputs labels={labels} task={editor.task} />}
          {editor.kind === "archive" && (
            <>
              <p><strong>{editor.task?.title ?? editor.project.name}</strong></p>
              <p>{editor.task
                ? "La tarea conservará su estado y sus fechas."
                : "Las tareas archivadas por separado seguirán en el archivo al restaurar el proyecto."}</p>
            </>
          )}
        </fieldset>
        {!archive && <p>{account ? "Se guardará en tu cuenta de Supabase." : "Se guardará únicamente en este navegador."}</p>}
        {error && <p id="input-error" role="alert">{error}</p>}
        <div className="actions">
          <button type="button" disabled={saving} onClick={() => ref.current?.close()}>Cancelar</button>
          <button className="primary" type="submit" disabled={saving}>
            {saving ? "Guardando…" : archive ? action : item ? "Guardar cambios" : "Crear " + subject}
          </button>
        </div>
      </form>
    </dialog>
  );
}
