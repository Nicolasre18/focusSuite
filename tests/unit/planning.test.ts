import { expect, test } from "vitest";
import { resolveChange, type Task, type WorkspaceData } from "../../src/lib/domain/workspace";
import { activeTasks, agenda, calendarTasks, dayGroup, dayOptions, daysIn, nextDate, offset, overlaps, period } from "../../src/lib/domain/planning";

const today = "2027-03-10";
const task: Task = {
  id: "t", projectId: "a", title: "Portada", description: "", priority: "Alta", archived: false,
  startDate: "", startTime: "", endDate: "2027-03-12", endTime: "", status: "En curso",
};
const data: WorkspaceData = {
  projects: [{ id: "a", name: "Revista", description: "", color: "Azul", icon: "book", archived: false }],
  labels: [], tasks: [task],
};

test("la selección se puede quitar y no altera los horarios ni el estado", () => {
  const change = { type: "select-day", id: task.id, day: today } as const;
  const selected = resolveChange(data, change, task.id) as Task;
  expect(selected).toEqual({ ...task, selectedDay: today });
  expect(dayGroup(selected, today)).toBe("Añadidas manualmente");
  expect(dayGroup(selected, "2027-03-11")).toBeUndefined();
  expect(dayGroup(selected, "2027-03-12")).toBe("Para hoy");
  expect(dayGroup(selected, "2027-03-13")).toBe("Vencidas");
  expect(resolveChange({ ...data, tasks: [selected] }, { ...change, day: null }, task.id)).toEqual(task);
  expect(() => resolveChange(data, { ...change, day: "2027-02-29" }, task.id)).toThrow("fecha");
  expect(() => resolveChange({ ...data, projects: [{ ...data.projects[0], archived: true }] }, change, task.id)).toThrow("archivado");
  expect(() => resolveChange({ ...data, tasks: [{ ...task, status: "Hecha" }] }, change, task.id)).toThrow("Reabre");
});

test("una finalización de hoy prevalece sobre el vencimiento y la selección", () => {
  const done: Task = { ...task, status: "Hecha", endDate: "2027-03-01", selectedDay: today,
    completedAt: new Date(2027, 2, 10, 23, 59).toISOString() };
  expect(dayGroup(done, today)).toBe("Completadas");
  expect(dayGroup(done, "2027-03-11")).toBeUndefined();
  expect(nextDate(done, "2027-02-28")).toBe("");
});

test("el alcance activo excluye las tareas y proyectos archivados y las omisiones", () => {
  const omitted = { ...task, id: "omit", omitted: true };
  expect(activeTasks({ ...data, tasks: [task, omitted, { ...task, archived: true }, { ...task, projectId: "b" }] })).toEqual([task]);
  expect(activeTasks({ ...data, projects: [{ ...data.projects[0], archived: true }] })).toEqual([]);
});

test("ordena por el siguiente extremo futuro sin duplicar intervalos y respeta fechas sin hora", () => {
  const interval = { ...task, startDate: "2027-03-11", startTime: "11:00" };
  const early = { ...interval, startTime: "09:00" };
  const floating = { ...task, endDate: "" };
  expect(agenda([task, interval, floating, early], (row) => nextDate(row, today))).toEqual([
    { date: "2027-03-11", rows: [early, interval] }, { date: "2027-03-12", rows: [task] },
  ]);
  expect(nextDate(interval, "2027-03-11")).toBe("2027-03-12");
  expect(dayGroup(interval, "2027-03-11")).toBe("Para hoy");
  expect(overlaps(floating, today)).toBe(false);
});

test("un intervalo cubre el cambio de año e incluye ambos extremos", () => {
  const interval = { ...task, startDate: "2027-12-31", endDate: "2028-01-02" };
  for (const date of ["2027-12-31", "2028-01-01", "2028-01-02"]) {
    expect(overlaps(interval, date)).toBe(true);
    expect(dayGroup(interval, date)).toBe("Para hoy");
  }
  expect(overlaps(interval, "2028-01-03")).toBe(false);
});

test("los intervalos que entran desde otro mes tienen una sola fila y se agrupan desde el día visible", () => {
  const span = { ...task, startDate: "2027-02-28", endDate: "2027-03-02" };
  const { groups } = calendarTasks([span, { ...span, projectId: "b" }], period(today, "Mes"), "a");
  expect(groups).toEqual([{ date: "2027-03-01", rows: [span] }]);
  expect(dayOptions([task, { ...task, selectedDay: today }], today, "PORT").options).toEqual([task]);
});

test.each(["Día", "Semana", "Mes"] as const)("periodos contiguos de %s y año bisiesto", (scale) => {
  const range = period("2028-02-29", scale);
  const days = daysIn(range);
  expect(days).toHaveLength({ Día: 1, Semana: 7, Mes: 29 }[scale]);
  expect(days).toContain("2028-02-29");
  expect(period(offset(range.end, 1), scale).start).toBe(offset(range.end, 1));
  expect(period(offset(range.start, -1), scale).end).toBe(offset(range.start, -1));
  expect(period("2027-01-01", "Semana")).toEqual({ start: "2026-12-28", end: "2027-01-03" });
});
