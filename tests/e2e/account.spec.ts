import { test, expect } from "@playwright/test";

test("la cuenta sin sesión no abre IndexedDB ni permite crear proyectos", async ({ page }) => {
  await page.goto("/cuenta");
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(/Keycloak|Supabase/);
  await expect(page.getByRole("button", { name: "Nuevo proyecto" })).toBeDisabled();
  expect(await page.evaluate(async () => (await indexedDB.databases()).length)).toBe(0);
  await page.getByRole("link", { name: "Abrir espacio local" }).click();
  await expect(page.getByRole("button", { name: "Crear proyecto" })).toBeVisible();
});
