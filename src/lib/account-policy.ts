export const origins = [
  "https://focus-suite-gilt.vercel.app",
  "http://localhost:3210",
  "http://127.0.0.1:3210",
];

export function callbackFor(origin: string | null) {
  return origin && origins.includes(origin) ? origin + "/auth/callback" : null;
}

export function authorized(metadata: Record<string, unknown> | undefined) {
  return metadata?.provider === "keycloak" &&
    (metadata.focus_suite_role === "usuario" || metadata.focus_suite_role === "admin");
}

export function oauthMethod(methods: unknown) {
  return Array.isArray(methods) && methods.some((entry) => entry?.method === "oauth");
}
