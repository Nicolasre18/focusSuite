"use server";

import { accountClient, identity } from "@/lib/supabase-server";
import { loadAccount, writeAccount } from "@/lib/account-data";
import { InvalidChange, type Change, type WorkspaceData } from "@/lib/domain/workspace";

type Result = { userId: string; id: string; askToComplete: boolean; data: WorkspaceData }
  | { problem: string; invalid?: boolean; field?: string };

export async function accountAction(expected?: string, change?: Change): Promise<Result> {
  try {
    const db = await accountClient();
    if (!db) return { problem: "Falta configurar Supabase en el servidor." };
    const user = await identity(db);
    if (user.state === "session") return { problem: "Entra con Keycloak para abrir tu cuenta." };
    if (user.state === "denied") return { problem: "Se necesita una identidad verificada de Keycloak." };
    if (user.state === "pending") return { problem: "Acceso pendiente. Verifica tu rol de Keycloak y vuelve a entrar." };
    if (!change) return { userId: user.id, id: "", askToComplete: false, data: await loadAccount(db) };
    if (expected !== user.id) return { problem: "La cuenta cambió. Vuelve a abrir tu espacio." };
    const saved = await writeAccount(db, change);
    if ("partial" in saved) return { problem: "Se guardó parte de la operación. Recarga y revisa la tarea y sus etiquetas antes de repetirla." };
    return { userId: user.id, ...saved };
  } catch (cause) {
    if (cause instanceof InvalidChange) return { problem: cause.message, invalid: true, field: cause.field };
    return { problem: "No se pudo confirmar la operación en Supabase. Recarga y revisa los datos antes de reintentar." };
  }
}

export async function sameAccount(expected: string) {
  const db = await accountClient();
  if (!db) return false;
  const current = await identity(db);
  return current.state === "ready" && current.id === expected;
}
