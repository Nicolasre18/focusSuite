import { resolveChange, shouldConfirmCompletion, type Change, type Project, type Task, type WorkspaceData } from "./domain/workspace";

function openWorkspace(onBlocked?: () => void): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("focus-suite", 3);

    request.onupgradeneeded = ({ oldVersion }) => {
      const db = request.result;
      if (oldVersion < 1) db.createObjectStore("projects", { keyPath: "id" });
      if (oldVersion < 2) db.createObjectStore("tasks", { keyPath: "id" });
      if (oldVersion < 3) db.createObjectStore("labels", { keyPath: "id" });
    };
    request.onblocked = () => onBlocked?.();
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
}

// Los proyectos de la fase anterior solo tenían nombre e identificador.
function readProject(saved: Partial<Project> & Pick<Project, "id" | "name">): Project {
  return { description: "", color: "Violeta", icon: "folder", archived: false, ...saved };
}

function write<T extends { id: string }>(store: IDBObjectStore, items: T[], record: T, creating: boolean) {
  if (creating) store.add(record);
  else store.put(record);
  const index = items.findIndex((item) => item.id === record.id);
  if (index === -1) items.push(record);
  else items[index] = record;
}

async function transaction(change?: Change, onBlocked?: () => void) {
  const db = await openWorkspace(onBlocked);
  try {
    return await new Promise<{ data: WorkspaceData; id: string; askToComplete: boolean }>((resolve, reject) => {
      const tx = db.transaction(["projects", "tasks", "labels"], change ? "readwrite" : "readonly");
      const projects = tx.objectStore("projects");
      const tasks = tx.objectStore("tasks");
      const labels = tx.objectStore("labels");
      const projectRead = projects.getAll();
      const taskRead = tasks.getAll();
      const labelRead = labels.getAll();
      const id = change ? change.id ?? crypto.randomUUID() : "";
      let data: WorkspaceData;
      let failure: unknown;
      let askToComplete = false;

      // Leer y validar en la misma transacción evita editar un proyecto ya archivado.
      labelRead.onsuccess = () => {
        try {
          data = { projects: projectRead.result.map(readProject), tasks: taskRead.result as Task[], labels: labelRead.result };
          if (!change) return;
          const record = resolveChange(data, change, id);
          if ("projectId" in record) {
            if (change.type === "step") {
              const before = data.tasks.find((task) => task.id === record.id);
              askToComplete = !!before && shouldConfirmCompletion(before, record, change.action);
            }
            write(tasks, data.tasks, record, !change.id);
          } else if ("archived" in record) write(projects, data.projects, record, !change.id);
          else write(labels, data.labels, record, true);
        } catch (error) {
          failure = error;
          tx.abort();
        }
      };
      tx.onabort = () => reject(failure ?? tx.error ?? new Error("Transacción cancelada"));
      tx.oncomplete = () => resolve({ data, id, askToComplete });
    });
  } finally {
    db.close();
  }
}

export async function loadWorkspace(onBlocked: () => void) {
  return (await transaction(undefined, onBlocked)).data;
}

export type Save = typeof saveChange;

export function saveChange(change: Change) {
  return transaction(change);
}
