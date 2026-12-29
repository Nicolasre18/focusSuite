"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { accountClient } from "@/lib/supabase-server";
import { callbackFor } from "@/lib/account-policy";

export async function signIn() {
  const redirectTo = callbackFor((await headers()).get("origin"));
  if (!redirectTo) redirect("/login?estado=origen");
  const db = await accountClient();
  if (!db) redirect("/login?estado=config");
  const { data, error } = await db.auth.signInWithOAuth({
    provider: "keycloak",
    options: { redirectTo, scopes: "openid email profile", skipBrowserRedirect: true },
  });
  if (error || !data.url) redirect("/login?estado=error");
  redirect(data.url);
}

export async function signOut() {
  const db = await accountClient();
  if (!db) redirect("/login?estado=config");
  const { error } = await db.auth.signOut({ scope: "local" });
  if (error) redirect("/login?estado=cierre");
  redirect("/login?estado=salida");
}
