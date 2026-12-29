// Solo para el operador autorizado. Nunca importar en la aplicación.
import { createClient } from "@supabase/supabase-js";

const [uid, subject, role] = process.argv.slice(2);
const secret = process.env.SUPABASE_SECRET_KEY;
const uuid = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;
async function run() {
  if (!secret || !uuid.test(uid) || !subject || !["usuario", "admin", "revocar"].includes(role)) {
    throw new Error();
  }
  const { auth: { admin } } = createClient("https://dqjvvygrcjnnwahjfkhg.supabase.co", secret,
    { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  const { data: { user }, error } = await admin.getUserById(uid);
  const identities = user?.identities?.filter(i => i.provider === "keycloak");
  if (error || !user || identities?.length !== 1 || identities[0].id !== subject) throw new Error();
  if (role !== "revocar" && (!user.email_confirmed_at || user.app_metadata.provider !== "keycloak" ||
      user.identities.length !== 1)) throw new Error();

  const value = role === "revocar" ? null : role;
  const result = await admin.updateUserById(uid, { app_metadata: { focus_suite_role: value } });
  if (result.error || !result.data.user || (result.data.user.app_metadata.focus_suite_role ?? null) !== value)
    throw new Error();
  console.log("Rol confirmado. Cierra la sesión local de A y vuelve a entrar.");
}
run().catch(() => {
  console.error("No se pudo confirmar el rol. Revisa el UUID de A, el sub de Keycloak, la identidad, el rol y el acceso administrativo.");
  process.exitCode = 1;
});
