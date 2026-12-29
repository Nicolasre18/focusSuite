import { priorities, type Task } from "./workspace";

export const dateGroups = ["Vencidas", "Hoy", "Próximas", "Sin fecha"] as const;
export const sorts = ["Vencimiento", "Título", "Prioridad"] as const;
export type Sort = (typeof sorts)[number];
export const emptyFilters = { title: "", priority: "", label: "", due: "" };
export type Filters = typeof emptyFilters;

export function localDay(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return [String(date.getFullYear()).padStart(4, "0"), pad(date.getMonth() + 1), pad(date.getDate())].join("-");
}

export function dueGroup(date: string, today: string) {
  if (!date) return "Sin fecha";
  if (date === today) return "Hoy";
  return date < today ? "Vencidas" : "Próximas";
}

export function filterTasks(tasks: Task[], filters: Filters, today: string) {
  const query = filters.title.trim().toLocaleLowerCase("es");
  return tasks.filter((task) => !task.archived &&
    (!query || task.title.toLocaleLowerCase("es").includes(query)) &&
    (!filters.priority || task.priority === filters.priority) &&
    (!filters.label || task.labelIds?.includes(filters.label)) &&
    (!filters.due || dueGroup(task.endDate, today) === filters.due));
}

const rank = (task: Task) => task.priority ? priorities.indexOf(task.priority) : -1;

export function sortedTasks(tasks: Task[], by: Sort) {
  return [...tasks].sort((a, b) => {
    if (by === "Vencimiento") {
      const date = (a.endDate || "99999").localeCompare(b.endDate || "99999");
      if (date) return date;
      const time = (a.endTime || "24:00").localeCompare(b.endTime || "24:00");
      if (time) return time;
    }
    if (by === "Prioridad" && rank(a) !== rank(b)) return rank(b) - rank(a);
    return a.title.localeCompare(b.title, "es");
  });
}
