import { expect, test, type Page } from "@playwright/test";

const heading = (page: Page) => page.getByRole("heading", { level: 1 });
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const dialog = (page: Page) => page.getByRole("dialog");
const task = (page: Page, name: string) => button(page, "Editar tarea " + name);

async function submit(page: Page, name: string) {
  await dialog(page).getByRole("button", { name, exact: true }).click();
  await expect(dialog(page)).not.toBeVisible();
}

async function createProject(page: Page, name: string) {
  await button(page, "Nuevo proyecto").click();
  await page.getByLabel("Nombre del proyecto").fill(name);
  await submit(page, "Crear proyecto");
  await expect(heading(page)).toHaveText(name);
}

async function createTask(page: Page, name: string) {
  await button(page, "Nueva tarea").click();
  await page.getByLabel("Título").fill(name);
  await submit(page, "Crear tarea");
  await expect(task(page, name)).toContainText("Pendiente");
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await createProject(page, "Diseño");
});

test("3.1 edita la identidad del proyecto y la conserva tras recargar", async ({ page }) => {
  await button(page, "Editar proyecto").click();
  await page.getByLabel("Nombre del proyecto").fill("  ");
  await button(page, "Guardar cambios").click();
  await expect(dialog(page).getByRole("alert")).toContainText("nombre");
  await page.getByLabel("Nombre del proyecto").fill("Revista Forma");
  await page.getByLabel("Descripción").fill("Preparación del primer número.");
  await page.getByRole("radio", { name: "Azul" }).check();
  await page.getByRole("radio", { name: "Estudios" }).check();
  await submit(page, "Guardar cambios");
  await page.reload();
  await expect(heading(page)).toHaveText("Revista Forma");
  await expect(page.getByText("Preparación del primer número.")).toBeVisible();
  await button(page, "Editar proyecto").click();
  await expect(page.getByRole("radio", { name: "Estudios" })).toBeChecked();
  await expect(page.getByRole("radio", { name: "Azul" })).toBeChecked();
});

test("3.2 alta mínima, límites y edición de campos opcionales", async ({ page }) => {
  await createTask(page, "X");
  await task(page, "X").click();
  const title = page.getByLabel("Título");
  await title.fill("   ");
  await button(page, "Guardar cambios").click();
  await expect(dialog(page).getByRole("alert")).toContainText("título");
  await title.fill("a".repeat(201));
  await button(page, "Guardar cambios").click();
  await expect(dialog(page).getByRole("alert")).toContainText("200");
  await title.fill("a".repeat(200));
  await page.getByLabel("Prioridad").selectOption("Alta");
  await page.getByLabel("Descripción").fill("Preparar la portada");
  await submit(page, "Guardar cambios");
  await page.reload();
  const saved = task(page, "a".repeat(200));
  await expect(saved).toContainText("Alta");
  await expect(saved).toContainText("Preparar la portada");
  await saved.click();
  await page.getByLabel("Prioridad").selectOption("");
  await page.getByLabel("Descripción").fill("");
  await submit(page, "Guardar cambios");
  await expect(saved).not.toContainText("Alta");
  await expect(saved).not.toContainText("Preparar la portada");
});

test("3.3 los horarios inválidos no descartan el formulario ni inventan horas", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await button(page, "Nueva tarea").click();
  await page.getByLabel("Título").fill("Imprimir");
  const start = page.getByLabel("Fecha de inicio");
  const time = page.getByLabel("Hora de inicio");
  const end = page.getByLabel("Fecha de finalización");
  const finish = page.getByLabel("Hora de finalización");
  await time.fill("16:00");
  await button(page, "Crear tarea").click();
  await expect(start).toBeFocused();
  await expect(dialog(page).getByRole("alert")).toContainText("fecha de inicio");
  await start.fill("2027-03-16");
  await end.fill("2027-03-16");
  await finish.fill("14:00");
  await button(page, "Crear tarea").click();
  await expect(dialog(page).getByRole("alert")).toContainText("anterior");
  await expect(time).toHaveValue("16:00");
  await expect(page.getByLabel("Título")).toHaveValue("Imprimir");
  await finish.fill("");
  await submit(page, "Crear tarea");
  await page.reload();
  await task(page, "Imprimir").click();
  await expect(time).toHaveValue("16:00");
  await expect(finish).toHaveValue("");
  await expect(end).toHaveValue("2027-03-16");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test("3.4 restaurar el proyecto conserva la marca de archivo individual y bloquea una edición obsoleta", async ({ page, context }) => {
  await createTask(page, "Portada");
  await createTask(page, "Índice");
  await button(page, "Archivar tarea Índice").click();
  await submit(page, "Archivar");
  const other = await context.newPage();
  await other.goto(page.url());
  await task(other, "Portada").click();
  await other.getByLabel("Título").fill("No guardar");
  await button(page, "Archivar proyecto").click();
  await submit(page, "Archivar");
  await button(other, "Guardar cambios").click();
  await expect(dialog(other).getByRole("alert")).toContainText("archivado");
  await other.close();
  await expect(heading(page)).toHaveText("Archivados");
  await expect(button(page, "Restaurar tarea Índice")).toHaveCount(0);
  await page.reload();
  await button(page, "Restaurar proyecto Diseño").click();
  await submit(page, "Restaurar");
  await expect(task(page, "Portada")).toContainText("Pendiente");
  await expect(task(page, "Índice")).toHaveCount(0);
  await page.getByRole("link", { name: "Archivados", exact: true }).click();
  await button(page, "Restaurar tarea Índice").click();
  await submit(page, "Restaurar");
  await page.getByRole("link", { name: "Diseño", exact: true }).click();
  await expect(task(page, "Índice")).toContainText("Pendiente");
  await expect(page.getByRole("button", { name: /^Editar tarea / })).toHaveCount(2);
});

test("3.5 conserva dos proyectos separados en el mismo navegador sin servicios externos", async ({ page, context, baseURL }) => {
  const external: string[] = [];
  await context.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.origin === baseURL) return route.continue();
    external.push(url.origin);
    return route.abort();
  });
  await createTask(page, "Boceto");
  await createProject(page, "Trabajo");
  await expect(task(page, "Boceto")).toHaveCount(0);
  await createTask(page, "Reunión");
  await page.close();
  const reopened = await context.newPage();
  await reopened.goto("/");
  for (const [name, own, other] of [["Diseño", "Boceto", "Reunión"], ["Trabajo", "Reunión", "Boceto"]]) {
    await reopened.getByRole("link", { name, exact: true }).click();
    await expect(task(reopened, own)).toBeVisible();
    await expect(task(reopened, other)).toHaveCount(0);
  }
  expect(external).toEqual([]);
});
