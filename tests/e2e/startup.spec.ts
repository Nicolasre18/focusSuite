import { expect, test } from "@playwright/test";

test("la vista previa arranca, responde al teclado y se reinicia al recargar", async ({ page }) => {
  const response = await page.goto("/ejemplo");
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle(/FocusSuite/);
  const status = page.getByRole("status");
  await expect(status).toHaveText("Pendiente");
  const current = page.getByRole("button", { name: "En curso" });
  await current.press("Space");
  await expect(current).toHaveAttribute("aria-pressed", "true");
  await expect(status).toHaveText("En curso");
  await page.getByRole("button", { name: "Hecha" }).click();
  await expect(status).toHaveText("Hecha");
  await page.reload();
  await expect(status).toHaveText("Pendiente");
});

test("el ejemplo cabe en una pantalla estrecha con movimiento reducido", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/ejemplo");
  await page.getByRole("button", { name: "Hecha" }).click();
  await expect(page.getByRole("status")).toHaveText("Hecha");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
