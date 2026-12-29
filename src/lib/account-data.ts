import type { SupabaseClient } from "@supabase/supabase-js";
import { resolveChange, shouldConfirmCompletion, type Change, type Task, type WorkspaceData } from "./domain/workspace";

type Row = Record<string, string | boolean | number | null>;

async function read(db: SupabaseClient, table: string, order: string, second: string) {
  const rows: Row[] = [];
  for (;;) {
    const { data, error } = await db.from(table).select("*").order(order).order(second)
      .range(rows.length, rows.length + 499);
    if (error) throw error;
    if (!data.length) break;
    rows.push(...data);
    if (data.length < 500) break;
  }
  return rows;
}

export async function loadAccount(db: SupabaseClient): Promise<WorkspaceData> {
  const [projects, labels, tasks, links, steps] = await Promise.all([
    read(db, "projects", "created_at", "id"), read(db, "labels", "name", "id"),
    read(db, "tasks", "created_at", "id"), read(db, "task_labels", "task_id", "label_id"),
    read(db, "checklist_items", "created_at", "id"),
  ]);
  const items = tasks.map((row) => ({
    id: row.id, projectId: row.project_id, archived: row.archived, status: row.status,
    title: row.title, description: row.description, priority: row.priority ?? "",
    startDate: row.start_date ?? "", endDate: row.end_date ?? "",
    startTime: String(row.start_time ?? "").slice(0, 5), endTime: String(row.end_time ?? "").slice(0, 5),
    selectedDay: row.selected_day ?? undefined, completedAt: row.completed_at ?? undefined,
    omitted: row.omitted, labelIds: [], checklist: [],
  } as Task));
  const byId = new Map(items.map((task) => [task.id, task]));
  for (const link of links) byId.get(String(link.task_id))?.labelIds?.push(String(link.label_id));
  for (const step of steps.sort((a,b) => Number(a.position) - Number(b.position))) {
    byId.get(String(step.task_id))?.checklist?.push({ id: String(step.id), text: String(step.text), done: !!step.done });
  }
  return {
    projects: projects.map(({ id, name, description, color, icon, archived }) =>
      ({ id, name, description, color, icon, archived })) as WorkspaceData["projects"],
    labels: labels.map(({ id, name, color }) => ({ id, name, color })) as WorkspaceData["labels"],
    tasks: items,
  };
}

export async function writeAccount(db: SupabaseClient, change: Change) {
  const before = await loadAccount(db);
  const record = resolveChange(before, change, change.id ?? crypto.randomUUID());
  let id = record.id;
  let written = false;
  async function persist(table: string, fields: Row, key?: string) {
    const query = key ? db.from(table).update(fields).eq("id", key) : db.from(table).insert(fields);
    const { data, error } = await query.select("id").single();
    if (error) throw error;
    written = true;
    return String(data.id);
  }

  try {
    switch (change.type) {
      case "project": {
        if (!("icon" in record)) throw Error();
        const { name, color, icon, description } = record;
        id = await persist("projects", { name, color, icon, description }, change.id);
        break;
      }
      case "label":
        id = await persist("labels", { name: change.name.trim(), color: change.color });
        break;
      case "archive-project":
      case "archive-task":
        await persist(change.type === "archive-project" ? "projects" : "tasks", { archived: change.archived }, id);
        break;
      case "move":
        await persist("tasks", { status: change.status }, id);
        break;
      case "select-day":
        await persist("tasks", { selected_day: change.day }, id);
        break;
      case "task": {
        if (!("projectId" in record)) throw Error();
        const fields = {
          title: record.title, description: record.description, priority: record.priority || null,
          start_date: record.startDate || null, start_time: record.startTime || null,
          end_date: record.endDate || null, end_time: record.endTime || null,
        };
        id = await persist("tasks", change.id ? fields : { ...fields, project_id: change.projectId }, change.id);
        const previous = before.tasks.find((t) => t.id === id)?.labelIds ?? [];
        const next = record.labelIds ?? [];
        const add = next.filter((key) => !previous.includes(key));
        const remove = previous.filter((key) => !next.includes(key));
        if (add.length) await db.from("task_labels").insert(add.map((label_id) => ({ task_id: id, label_id }))).throwOnError();
        if (remove.length) await db.from("task_labels").delete().eq("task_id", id).in("label_id", remove).throwOnError();
        break;
      }
      case "step": {
        const action = change.action;
        if (action.type === "add") {
          await persist("checklist_items", { task_id: id, text: action.text.trim() });
        } else {
          const table = db.from("checklist_items");
          const request = action.type === "remove" ? table.delete() : table.update(
            action.type === "check" ? { done: action.done } : { text: action.text.trim() });
          await request.eq("task_id", id).eq("id", action.stepId).select("id").single().throwOnError();
          written = true;
        }
        break;
      }
      default: throw Error();
    }
    const data = await loadAccount(db);
    const old = before.tasks.find((task) => task.id === id);
    const current = data.tasks.find((task) => task.id === id);
    const askToComplete = change.type === "step" && !!old && !!current &&
      shouldConfirmCompletion(old, current, change.action);
    return { data, id, askToComplete };
  } catch (error) {
    if (written) return { partial: true } as const;
    throw error;
  }
}
