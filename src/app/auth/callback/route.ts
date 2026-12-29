import { type NextRequest, NextResponse } from "next/server";
import { accountClient, identity } from "@/lib/supabase-server";
import { callbackFor } from "@/lib/account-policy";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const headers = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" };
  function finish(location: string) {
    return new NextResponse(null, { status: 303, headers: { ...headers, Location: location } });
  }
  if (params.has("error")) {
    return finish(params.get("error") === "access_denied" ? "/login?estado=cancelado" : "/login?estado=error");
  }
  const code = params.get("code");
  if (!code || params.getAll("code").length !== 1 || !callbackFor(request.nextUrl.origin)) {
    return finish("/login?estado=error");
  }
  try {
    const db = await accountClient();
    if (!db) return finish("/login?estado=config");
    const { error } = await db.auth.exchangeCodeForSession(code);
    if (error) return finish("/login?estado=error");
    const account = await identity(db);
    if (account.state === "ready") return finish("/cuenta#mi-dia");
    return finish(account.state === "pending" ? "/login?estado=pendiente" : "/login?estado=denegado");
  } catch {
    return finish("/login?estado=error");
  }
}
