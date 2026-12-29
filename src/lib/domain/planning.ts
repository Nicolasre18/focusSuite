import { emptyFilters, filterTasks, localDay } from "./board";
import type { Task, WorkspaceData } from "./workspace";

export const dayGroups = ["Vencidas", "Para hoy", "Añadidas manualmente", "Completadas"] as const;
export const scales = ["Día", "Semana", "Mes"] as const;
export type Scale = typeof scales[number];
export type Period = { start: string; end: string };

export function activeTasks(data: WorkspaceData, projectId?: string) {
  const ids = new Set(data.projects.filter((p) => !p.archived && (!projectId || projectId === p.id)).map((p) => p.id));
  return data.tasks.filter((t) => ids.has(t.projectId) && !t.archived && !("omitted" in t && t.omitted));
}

export function overlaps(task: Task, start: string, end = start) {
  const first = task.startDate || task.endDate;
  const last = task.endDate || task.startDate;
  return !!first && first <= end && last >= start;
}

export function dayGroup(task: Task, today: string): typeof dayGroups[number] | undefined {
  if (task.status === "Hecha") {
    return task.completedAt && localDay(new Date(task.completedAt)) === today ? "Completadas" : undefined;
  }
  if (task.endDate && task.endDate < today) return "Vencidas";
  if (overlaps(task, today)) return "Para hoy";
  if (task.selectedDay === today) return "Añadidas manualmente";
}

export function dayOptions(tasks: Task[], today: string, title: string) {
  const candidates = tasks.filter((task) => task.status !== "Hecha" && !dayGroup(task, today));
  return { candidates, options: filterTasks(candidates, { ...emptyFilters, title }, today) };
}

export function timeOn(task: Task, date: string) {
  return (task.startDate === date && task.startTime) || (task.endDate === date && task.endTime) || "";
}

export function calendarTasks(tasks: Task[], range: Period, projectId: string) {
  const scoped = tasks.filter((task) => (!projectId || task.projectId === projectId) &&
    overlaps(task, range.start, range.end));
  const groups = agenda(scoped, (task) => {
    const first = task.startDate || task.endDate;
    return first < range.start ? range.start : first;
  });
  return { scoped, groups };
}

export function nextDate(task: Task, today: string) {
  if (task.status === "Hecha") return "";
  if (task.startDate > today) return task.startDate;
  return task.endDate > today ? task.endDate : "";
}

export function agenda(tasks: Task[], dateOf: (task: Task) => string) {
  const groups = new Map<string, Task[]>();
  for (const task of tasks) {
    const day = dateOf(task);
    if (!day) continue;
    if (!groups.has(day)) groups.set(day, []);
    groups.get(day)?.push(task);
  }
  return [...groups].sort(([a], [b]) => a.localeCompare(b)).map(([date, rows]) => {
    rows.sort((a, b) => timeOn(a, date).localeCompare(timeOn(b, date)) || a.title.localeCompare(b.title, "es"));
    return { date, rows };
  });
}

// El mediodía local evita que un cambio de huso u horario desplace la fecha civil.
export function civil(day: string) {
  return new Date(day + "T12:00:00");
}

export function offset(day: string, days: number) {
  const date = civil(day);
  date.setDate(date.getDate() + days);
  return localDay(date);
}

export function period(day: string, scale: Scale): Period {
  if (scale === "Día") return { start: day, end: day };
  if (scale === "Semana") {
    const start = offset(day, -((civil(day).getDay() + 6) % 7));
    const end = offset(start, 6);
    return { start, end: end.length > 10 ? "9999-12-31" : end };
  }
  const start = day.slice(0, 8) + "01";
  const end = civil(start);
  end.setMonth(end.getMonth() + 1, 0);
  return { start, end: localDay(end) };
}

export function daysIn(range: Period) {
  const result: string[] = [];
  for (let day = range.start; day <= range.end; day = offset(day, 1)) {
    result.push(day);
    if (day === range.end) break;
  }
  return result;
}
