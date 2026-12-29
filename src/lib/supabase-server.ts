import { createServerClient, type CookieMethodsServer } from "@supabase/ssr";
import { cookies } from "next/headers";
import { authorized, oauthMethod } from "./account-policy";

export function serverClient(storage: CookieMethodsServer) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  return createServerClient(url, key, {
    auth: { flowType: "pkce" },
    cookieOptions: { path: "/", sameSite: "lax", httpOnly: true, secure: !!process.env.VERCEL },
    cookies: storage,
  });
}

export async function accountClient() {
  const jar = await cookies();
  return serverClient({
    getAll: () => jar.getAll(),
    setAll: (values) => {
      for (const { name, value, options } of values) jar.set(name, value, options);
    },
  });
}

export async function identity(db: NonNullable<ReturnType<typeof serverClient>>) {
  const { data: { user }, error } = await db.auth.getUser();
  if (error?.name === "AuthRetryableFetchError") throw error;
  if (error || !user) return { state: "session" } as const;
  const { data, error: claimsError } = await db.auth.getClaims();
  if (claimsError?.name === "AuthRetryableFetchError") throw claimsError;
  const claims = data?.claims;
  if (!claims || claims.sub !== user.id || !oauthMethod(claims.amr) ||
      user.app_metadata.provider !== "keycloak" || !user.email_confirmed_at) {
    return { state: "denied" } as const;
  }
  if (!authorized(user.app_metadata) || !authorized(claims.app_metadata)) {
    return { state: "pending" } as const;
  }
  return { state: "ready", id: user.id } as const;
}
