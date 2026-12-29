import { expect, test } from "@playwright/test";

test("cancelar limpia los parámetros y permite reintentar sin pedir contraseñas", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/auth/callback?error=access_denied&error_description=privado&next=https://example.org");
  await expect(page).toHaveURL("/login?estado=cancelado");
  await expect(page.getByRole("status").filter({hasText:"Cancelaste"})).toBeVisible();
  await expect(page.locator("input:not([type=hidden])")).toHaveCount(0);
  await page.getByRole("button", { name: "Entrar con Keycloak" }).click();
  // El puerto de pruebas 3211 queda fuera de los tres orígenes autorizados.
  await expect(page).toHaveURL("/login?estado=origen");
});

test("retornos incompletos y ambiguos se rechazan sin incluir parámetros externos", async ({ request }) => {
  for (const query of ["next=//example.org", "code=a&code=b", "error=server_error"]) {
    const response = await request.get("/auth/callback?" + query, { maxRedirects: 0 });
    expect(response.status()).toBe(303);
    expect(response.headers().location).toBe("/login?estado=error");
    expect(response.headers()["cache-control"]).toContain("no-store");
  }
});
