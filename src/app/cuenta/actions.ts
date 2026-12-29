"use server";

import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { loadAccount, writeAccount } from "@/lib/account-data";
import { InvalidChange, type Change, type WorkspaceData } from "@/lib/domain/workspace";

type Result = { userId: string; id: string; askToComplete: boolean; data: WorkspaceData }
  | { problem: string; invalid?: boolean; field?: string };

export async function accountAction(expected?: string, change?: Change): Promise<Result> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return { problem: "Falta configurar Supabase en el servidor." };
  try {
    const jar = await cookies();
    const db = createServerClient(url, key, {
      cookies: {
        getAll: () => jar.getAll(),
        setAll: (values) => values.forEach(({ name, value, options }) => jar.set(name, value, options)),
      },
    });
    const { data: { user }, error } = await db.auth.getUser();
    if (error || !user) {
      const settings = await fetch(new URL("/auth/v1/settings", url), {
        headers: { apikey: key }, cache: "no-store",
      });
      if (!settings.ok) return { problem: "No se pudo validar la configuración de Supabase." };
      const enabled = (await settings.json()).external?.keycloak;
      return { problem: enabled ? "Se necesita una sesión de Keycloak para abrir la cuenta." :
        "Supabase responde. Falta habilitar Keycloak en Authentication → Providers." };
    }
    if (user.app_metadata.provider !== "keycloak" ||
      !["usuario", "admin"].includes(user.app_metadata.focus_suite_role)) {
      return { problem: "La cuenta necesita un rol autorizado de FocusSuite. Vuelve a iniciar sesión tras su asignación." };
    }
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
