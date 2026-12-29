import { expect, it } from "vitest";
import { callbackFor, origins } from "../../src/lib/account-policy";
import { identity } from "../../src/lib/supabase-server";

it("solo permite callbacks de A con origen exacto", () => {
  for (const origin of origins) expect(callbackFor(origin)).toBe(origin + "/auth/callback");
  for (const origin of [null, origins[0]+".evil.org", origins[0]+"@evil.org", "http://localhost:3211", "//evil.org"])
    expect(callbackFor(origin)).toBeNull();
});

function verify(role = "usuario", tokenRole = role, method = "oauth", provider = "keycloak",
                sub = "a", verified = true, expired = false) {
  const user = { id: "a", email_confirmed_at: verified ? "2026" : null,
    app_metadata: { provider, focus_suite_role: role },
    user_metadata: { focus_suite_role: "admin" } };
  const claims = { sub, amr: [{ method }], app_metadata: { provider, focus_suite_role: tokenRole } };
  return identity({ auth: {
    getUser: async () => ({ data: { user: expired ? null : user }, error: expired }),
    getClaims: async () => ({ data: { claims } }),
  } } as unknown as Parameters<typeof identity>[0]);
}

it("exige usuario vigente y autorización en el servidor y el token", async () => {
  for (const role of ["usuario", "admin"]) expect(await verify(role)).toEqual({ state: "ready", id: "a" });
  expect((await verify("", "admin")).state).toBe("pending");
  expect((await verify("usuario", "")).state).toBe("pending");
  expect((await verify("otro")).state).toBe("pending");
  expect((await verify("usuario", "usuario", "password")).state).toBe("denied");
  expect((await verify("usuario", "usuario", "oauth", "email")).state).toBe("denied");
  expect((await verify("usuario", "usuario", "oauth", "keycloak", "b")).state).toBe("denied");
  expect((await verify("usuario", "usuario", "oauth", "keycloak", "a", false)).state).toBe("denied");
  expect((await verify("usuario", "usuario", "oauth", "keycloak", "a", true, true)).state).toBe("session");
});
