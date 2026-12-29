import { expect, test } from "vitest";
import {
  resolveChange, validateTask, type TaskFields, type WorkspaceData, type Task,
} from "../../src/lib/domain/workspace";

const fields: TaskFields = {
  title: "X", priority: "", description: "",
  startDate: "", startTime: "", endDate: "", endTime: "",
};
const task: Task = { ...fields, projectId: "p", id: "t", status: "En curso", archived: false };
const data: WorkspaceData = {
  projects: [{ id: "p", name: "A", description: "", archived: false, icon: "book", color: "Azul" }],
  tasks: [task], labels: [],
};

test.each([1, 200])("acepta títulos de %i caracteres después de recortar", (length) => {
  const title = "a".repeat(length);
  expect(validateTask({ ...fields, title: "  " + title + " " }).title).toBe(title);
});
test.each(["", "    ", "a".repeat(201)])("rechaza títulos vacíos o demasiado largos (%#)", (title) => {
  expect(() => validateTask({ ...fields, title })).toThrow("título");
});
test("mantiene el límite UTF-16 del servicio de enfoque", () => {
  expect(validateTask({ ...fields, title: "🎯".repeat(100) }).title.length).toBe(200);
  expect(() => validateTask({ ...fields, title: "🎯".repeat(100) + "a" })).toThrow("título");
});

test("la tarea mínima nace en Pendiente y admite cambiar y borrar los campos opcionales", () => {
  const created = resolveChange(data, { type: "task", projectId: "p", fields }, "new");
  expect(created).toMatchObject({ status: "Pendiente", ...fields });
  const edit = { type: "task", id: "t", projectId: "p", fields } as const;
  const edited = resolveChange(data, { ...edit, fields: { ...fields, priority: "Alta", description: "  Texto  " } }, "t");
  expect(edited).toMatchObject({ status: "En curso", priority: "Alta", description: "Texto" });
  expect(resolveChange({ ...data, tasks: [edited as Task] }, edit, "t")).toEqual(task);
  expect(() => validateTask({ ...fields, priority: "Otra" } as unknown as TaskFields)).toThrow("prioridad");
});

test.each([
  {}, { startDate: "2028-02-29" }, { endDate: "2027-09-02", endTime: "00:00" },
  { startDate: "2027-09-02", startTime: "13:00", endDate: "2027-09-02" },
  { startDate: "2027-09-02", startTime: "23:00", endDate: "2027-09-03", endTime: "01:00" },
])("conserva la precisión del horario (%#)", (values) => {
  expect(validateTask({ ...fields, ...values })).toEqual({ ...fields, ...values });
});
test.each([
  { startTime: "11:00" }, { endTime: "09:00" },
  { startDate: "0000-01-01" }, { startDate: "2027-02-29" }, { endDate: "2027-09-02", endTime: "24:00" },
  { startDate: "2027-09-03", endDate: "2027-09-02" },
  { startDate: "2027-09-02", startTime: "16:00", endDate: "2027-09-02", endTime: "14:00" },
])("rechaza horarios incompletos o imposibles (%#)", (values) => {
  expect(() => validateTask({ ...fields, ...values })).toThrow();
});

test("el archivo de un proyecto impide toda escritura sobre sus tareas", () => {
  const archived = { ...data, projects: [{ ...data.projects[0], archived: true }] };
  expect(() => resolveChange(archived, { type: "task", projectId: "p", fields }, "new")).toThrow("archivado");
  expect(() => resolveChange(archived, { type: "task", projectId: "p", fields, id: "t" }, "t")).toThrow("archivado");
  for (const state of [true, false]) {
    expect(() => resolveChange(archived, { type: "archive-task", id: "t", archived: state }, "t")).toThrow("archivado");
  }
  expect(resolveChange(data, { type: "archive-task", id: "t", archived: true }, "t"))
    .toEqual({ ...task, archived: true });
});

test("una tarea no se puede reasignar o crear en un proyecto inexistente", () => {
  const edit = { type: "task", fields, projectId: "other" } as const;
  expect(() => resolveChange(data, edit, "new")).toThrow("registro");
  const both = { ...data, projects: [...data.projects, { ...data.projects[0], id: "other" }] };
  expect(() => resolveChange(both, { ...edit, id: "t" }, "t")).toThrow("otro proyecto");
});
