export const colors = {
  Violeta: "#5941d9", Azul: "#2266c7", Verde: "#087764",
  Naranja: "#be5314", Rosa: "#b63474", Grafito: "#484762",
};
export const symbols = {
  folder: "Carpeta", book: "Estudios", briefcase: "Trabajo",
  home: "Casa", star: "Estrella", heart: "Personal",
};
export const priorities = ["Baja", "Media", "Alta"] as const;

export type ProjectFields = {
  name: string;
  description: string;
  color: keyof typeof colors;
  icon: keyof typeof symbols;
};

export const states = ["Pendiente", "En curso", "Hecha"] as const;
export type Status = (typeof states)[number];
export type Label = { id: string; name: string; color: keyof typeof colors };
export type Step = { id: string; text: string; done: boolean };

export type TaskFields = {
  labelIds?: string[];
  title: string;
  description: string;
  priority: "" | (typeof priorities)[number];
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
};

type Entry = { id: string; archived: boolean };
export type Project = ProjectFields & Entry;
export type Task = TaskFields & Entry & {
  projectId: string;
  status: Status;
  selectedDay?: string;
  completedAt?: string;
  checklist?: Step[];
};
export type WorkspaceData = { projects: Project[]; tasks: Task[]; labels: Label[] };

export type StepAction =
  | { type: "add"; stepId: string; text: string }
  | { type: "edit"; stepId: string; text: string }
  | { type: "remove"; stepId: string }
  | { type: "check"; stepId: string; done: boolean };

export type Change =
  | { type: "select-day"; id: string; day: string | null }
  | { type: "label"; id?: never; name: string; color: Label["color"] }
  | { type: "move"; id: string; status: Status; at: string; fromChecklist?: boolean }
  | { type: "step"; id: string; action: StepAction }
  | { type: "project"; id?: string; fields: ProjectFields }
  | { type: "task"; id?: string; projectId: string; fields: TaskFields }
  | { type: "archive-project" | "archive-task"; id: string; archived: boolean };

export class InvalidChange extends Error {
  constructor(message: string, readonly field?: string) { super(message); }
}

function validateMoment(label: string, date: string, time: string) {
  const field = label === "inicio" ? "start" : "end";
  if (time && !date) throw new InvalidChange("Indica la fecha de " + label + " para guardar la hora.", field + "Date");
  if (date) {
    const instant = new Date(date + "T00:00:00Z");
    if (date.startsWith("0000") || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(instant.valueOf())
      || instant.toISOString().slice(0, 10) !== date) {
      throw new InvalidChange("Revisa la fecha de " + label + ".", field + "Date");
    }
  }
  if (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
    throw new InvalidChange("Revisa la hora de " + label + ".", field + "Time");
  }
}

export function validateTask(fields: TaskFields): TaskFields {
  const title = fields.title.trim();
  // Mismo límite UTF-16 que el contrato del temporizador.
  if (!title || title.length > 200 || title.includes("\0")) {
    throw new InvalidChange("Escribe un título de entre 1 y 200 caracteres.", "title");
  }
  if (fields.priority !== "" && !priorities.some((value) => value === fields.priority)) {
    throw new InvalidChange("Elige una prioridad válida.", "priority");
  }
  const { startDate, startTime, endDate, endTime } = fields;
  validateMoment("inicio", startDate, startTime);
  validateMoment("finalización", endDate, endTime);
  if (startDate && endDate && (endDate < startDate ||
    (endDate === startDate && startTime && endTime && endTime < startTime))) {
    throw new InvalidChange("La finalización no puede ser anterior al inicio.", endDate === startDate ? "endTime" : "endDate");
  }
  return { ...fields, title, description: fields.description.trim() };
}

function find<T extends { id: string }>(records: T[], id: string): T {
  const item = records.find((record) => record.id === id);
  if (!item) throw new InvalidChange("No se encontró el registro. Recarga el espacio local.");
  return item;
}

function requireActive(item: Entry) {
  if (item.archived) throw new InvalidChange("El registro está archivado. Restáuralo antes de hacer cambios.");
}

export function progress(steps: Step[] = []) {
  const done = steps.filter((step) => step.done).length;
  const total = steps.length;
  const percent = !total ? 0 : done === total ? 100 : Math.min(99, Math.round(100 * done / total));
  return { done, total, percent };
}

export function shouldConfirmCompletion(before: Task, after: Task, action: StepAction) {
  return action.type === "check" && action.done && after.status !== "Hecha" &&
    before.checklist?.some((step) => step.id === action.stepId && !step.done) === true &&
    after.checklist?.every((step) => step.done) === true;
}

function updateSteps(steps: Step[], action: StepAction): Step[] {
  const { stepId } = action;
  const text = "text" in action ? action.text.trim() : "";
  if ("text" in action && !text) throw new InvalidChange("Escribe el nombre de la subtarea.");
  if (action.type === "add") {
    if (steps.some((step) => step.id === stepId)) throw new InvalidChange("La subtarea ya existe.");
    return [...steps, { id: stepId, text, done: false }];
  }
  const current = find(steps, stepId);
  if (action.type === "remove") return steps.filter((step) => step !== current);
  const updated = action.type === "edit" ? { ...current, text } : { ...current, done: action.done };
  return steps.map((step) => step === current ? updated : step);
}

export function resolveChange(data: WorkspaceData, change: Change, id: string): Project | Task | Label {
  switch (change.type) {
    case "label": {
      if (!change.name.trim() || !Object.hasOwn(colors, change.color)) {
        throw new InvalidChange("Indica un nombre y elige un color.");
      }
      return { id, name: change.name.trim(), color: change.color };
    }
    case "select-day":
    case "move":
    case "step": {
      const task = find(data.tasks, change.id);
      requireActive(find(data.projects, task.projectId));
      requireActive(task);
      if (change.type === "select-day") {
        if (change.day !== null) {
          if (task.status === "Hecha") throw new InvalidChange("Reabre la tarea para añadirla a Mi día.");
          if (!change.day) throw new InvalidChange("Elige un día válido.");
          validateMoment("inicio", change.day, "");
        }
        return { ...task, selectedDay: change.day ?? undefined };
      }
      if (change.type === "step") {
        return { ...task, checklist: updateSteps(task.checklist ?? [], change.action) };
      }
      if (!states.includes(change.status)) throw new InvalidChange("Estado desconocido.");
      if (change.fromChecklist && (!task.checklist?.length || task.checklist.some((step) => !step.done))) {
        throw new InvalidChange("Quedan subtareas pendientes. Recarga el proyecto.");
      }
      if (task.status === change.status) return task;
      return { ...task, status: change.status, completedAt: change.status === "Hecha" ? change.at : undefined };
    }
    case "project": {
      if (change.id) requireActive(find(data.projects, change.id));
      const { name, description, color, icon } = change.fields;
      if (!name.trim()) throw new InvalidChange("Escribe un nombre para tu proyecto.", "name");
      if (!Object.hasOwn(colors, color) || !Object.hasOwn(symbols, icon)) {
        throw new InvalidChange("Selecciona un color y un icono.");
      }
      return { id, name: name.trim(), description: description.trim(), color, icon, archived: false };
    }
    case "task": {
      requireActive(find(data.projects, change.projectId));
      const previous = change.id ? find(data.tasks, change.id) : undefined;
      if (previous) {
        requireActive(previous);
        if (previous.projectId !== change.projectId) throw new InvalidChange("La tarea pertenece a otro proyecto.");
      }
      const fields = validateTask(change.fields);
      if (fields.labelIds) {
        fields.labelIds = [...new Set(fields.labelIds)];
        for (const labelId of fields.labelIds) find(data.labels, labelId);
      }
      return {
        ...previous, ...fields, id,
        status: previous?.status ?? "Pendiente", archived: false, projectId: change.projectId,
      };
    }
    case "archive-project":
      return { ...find(data.projects, change.id), archived: change.archived };
    case "archive-task": {
      const task = find(data.tasks, change.id);
      requireActive(find(data.projects, task.projectId));
      return { ...task, archived: change.archived };
    }
  }
}
