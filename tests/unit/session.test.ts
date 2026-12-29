import { expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "@/app/auth/callback/route";
import { signOut } from "@/app/auth/actions";
import { accountAction } from "@/app/cuenta/actions";
import { writeAccount } from "@/lib/account-data";
import { redirect } from "next/navigation";

const auth = vi.hoisted(() => ({
  exchangeCodeForSession: vi.fn().mockResolvedValue({ error: null }),
  signOut: vi.fn().mockResolvedValue({ error: null }),
}));
const state = vi.hoisted(() => vi.fn());
vi.mock("@/lib/supabase-server", () => ({ accountClient: async () => ({ auth }), identity: state }));
vi.mock("@/lib/account-data", () => ({ writeAccount: vi.fn(), loadAccount: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

it("intercambia un código una vez y solo redirige a destinos internos", async () => {
  for (const [result, destination] of [
    ["ready", "/cuenta#mi-dia"], ["pending", "/login?estado=pendiente"], ["denied", "/login?estado=denegado"],
  ]) {
    auth.exchangeCodeForSession.mockClear();
    state.mockResolvedValue({ state: result });
    const response = await GET(new NextRequest("https://focus-suite-gilt.vercel.app/auth/callback?code=prueba&next=//example.org"));
    expect(auth.exchangeCodeForSession).toHaveBeenCalledExactlyOnceWith("prueba");
    expect(response.headers.get("location")).toBe(destination);
  }
});

it("cierra solo la sesión actual y rechaza escrituras sin sesión o de otra cuenta", async () => {
  await signOut();
  expect(auth.signOut).toHaveBeenCalledWith({ scope: "local" });
  expect(redirect).toHaveBeenCalledWith("/login?estado=salida");
  for (const user of [{ state: "session" }, { state: "pending" }, { state: "ready", id: "otra" }]) {
    state.mockResolvedValue(user);
    expect(await accountAction("original", { type: "archive-project", id: "p", archived: true })).toHaveProperty("problem");
  }
  expect(writeAccount).not.toHaveBeenCalled();
});
