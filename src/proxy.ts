import { NextResponse, type NextRequest } from "next/server";
import { serverClient } from "@/lib/supabase-server";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const db = serverClient({
    getAll: () => request.cookies.getAll(),
    setAll(values, headers) {
      for (const { name, value } of values) request.cookies.set(name, value);
      response = NextResponse.next({ request });
      for (const [name, value] of Object.entries(headers)) response.headers.set(name, value);
      for (const { name, value, options } of values) response.cookies.set(name, value, options);
    },
  });
  // La autorización de cada operación se vuelve a comprobar en el servidor.
  if (db && request.method === "GET") await db.auth.getClaims();
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = { matcher: ["/cuenta/:path*", "/login"] };
