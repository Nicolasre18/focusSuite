import { expect, test } from "vitest";
import { type WorkspaceData, resolveChange, type Task, progress } from "../../src/lib/domain/workspace";
import { emptyFilters, filterTasks, localDay, sortedTasks } from "../../src/lib/domain/board";

const task: Task = {
  id: "t", title: "Informe final", description: "", status: "En curso", archived: false, projectId: "p",
  startDate: "", startTime: "", endDate: "2028-02-29", endTime: "", priority: "Alta", labelIds: ["x"],
};
const data: WorkspaceData = {
  tasks: [task], projects: [{ id: "p", name: "Estudio", icon: "book", color: "Verde", archived: false, description: "" }],
  labels: [{ id: "x", name: "Clase", color: "Azul" }],
};

test("la finalización se registra una vez y se limpia al reabrir", () => {
  const change = { type: "move", id: "t", status: "Hecha", at: "2028-02-28T23:59:00Z" } as const;
  const done = resolveChange(data, change, "t") as Task;
  expect(done.completedAt).toBe(change.at);
  const updated = { ...data, tasks: [done] };
  expect(resolveChange(updated, { ...change, at: "2028-02-29T00:00:01Z" }, "t")).toEqual(done);
  expect(resolveChange(updated, { ...change, status: "En curso" as const }, "t")).toEqual(task);
  expect(() => resolveChange(data, { ...change, fromChecklist: true }, "t")).toThrow("subtareas");
  expect(() => resolveChange({ ...data, tasks: [{ ...task, archived: true }] }, change, "t")).toThrow("archivado");
});

test("el progreso vacío y las subtareas pendientes impiden una confirmación obsoleta", () => {
  expect(progress()).toEqual({ total: 0, done: 0, percent: 0 });
  const step = { type: "step", id: "t", action: { type: "add", stepId: "s", text: "  Leer " } } as const;
  const updated = resolveChange(data, step, "t") as Task;
  expect(updated.checklist).toEqual([{ id: "s", text: "Leer", done: false }]);
  expect(task.checklist).toBeUndefined();
  expect(() => resolveChange({ ...data, tasks: [updated] },
    { type: "move", id: "t", status: "Hecha", at: "2028-02-29T00:00:01Z", fromChecklist: true }, "t")).toThrow("pendientes");
  expect(() => resolveChange({ ...data, projects: [{ ...data.projects[0], archived: true }] }, step, "t")).toThrow("archivado");
});

test("el 100 % se reserva para listas completas", () => {
  const steps = Array.from({ length: 200 }, (_, i) => ({ id: String(i), text: "Paso", done: i !== 0 }));
  expect(progress(steps).percent).toBeLessThan(100);
});

test("los filtros se intersectan por título, prioridad, etiqueta y día local", () => {
  const filters = { title: "  FORME", priority: "Alta", label: "x", due: "Hoy" };
  const tasks = [task, { ...task, archived: true }, { ...task, priority: "" as const },
    { ...task, labelIds: [] }, { ...task, title: "Otro", description: "Informe" }];
  expect(filterTasks(tasks, filters, localDay(new Date(2028, 1, 29, 23, 59)))).toEqual([task]);
  expect(filterTasks(tasks, filters, localDay(new Date(2028, 2, 1)))).toEqual([]);
  expect(filterTasks(tasks, { ...filters, due: "Vencidas" }, "2028-03-01")).toEqual([task]);
  expect(filterTasks(tasks, emptyFilters, "2028-03-01")).toHaveLength(4);
});

test("la lista ordena sin alterar el tablero y coloca al final las tareas sin fecha", () => {
  const tasks = [{ ...task, endDate: "" }, task, { ...task, endTime: "12:00" }, { ...task, endTime: "09:00" }];
  expect(sortedTasks(tasks, "Vencimiento")).toEqual([tasks[3], tasks[2], task, tasks[0]]);
  expect(tasks[0].endDate).toBe("");
});
