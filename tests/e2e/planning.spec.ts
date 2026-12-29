import { expect, test, type Page } from "@playwright/test";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const task = (page: Page, name: string) => button(page, "Editar tarea " + name);
const group = (page: Page, name: string) => page.getByRole("region", { name, exact: true });
const cards = (page: Page) => page.getByRole("button", { name: /^Editar tarea / });
const go = (page: Page, name: string) => page.getByRole("link", { name, exact: true }).click();

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date(2027, 2, 10, 10) });
  await page.goto("/ejemplo");
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open("focus-suite", 3);
      req.onupgradeneeded = () => {
        for (const store of ["projects", "tasks", "labels"]) req.result.createObjectStore(store, { keyPath: "id" });
      };
      req.onerror = () => reject(req.error);
      req.onsuccess = () => resolve(req.result);
    });
    const tx = db.transaction(["projects", "tasks", "labels"], "readwrite");
    const projects = tx.objectStore("projects");
    projects.add({ id: "a", name: "Revista Forma", icon: "book", color: "Azul", archived: false });
    projects.add({ id: "b", name: "Estudio", icon: "briefcase", color: "Verde", archived: false });
    projects.add({ id: "c", name: "Antiguo", icon: "folder", color: "Grafito", archived: true });
    tx.objectStore("labels").add({ id: "x", name: "Editorial", color: "Violeta" });
    const base = { projectId: "a", description: "", archived: false, status: "Pendiente",
      startDate: "", startTime: "", endDate: "", endTime: "", priority: "Media" };
    const tasks = tx.objectStore("tasks");
    tasks.add({ ...base, id: "1", title: "Corregir el índice", endDate: "2027-03-09", priority: "Alta" });
    tasks.add({ ...base, id: "2", title: "Revisar ilustraciones", projectId: "b", startDate: "2027-03-10",
      startTime: "14:00", endDate: "2027-03-10", endTime: "16:00", status: "En curso" });
    tasks.add({ ...base, id: "3", title: "Enviar textos", endDate: "2027-03-10", labelIds: ["x"] });
    tasks.add({ ...base, id: "4", title: "Preparar portada", endDate: "2027-03-12", labelIds: ["x"], priority: "Alta" });
    tasks.add({ ...base, id: "5", title: "Reunión de equipo", projectId: "b", startDate: "2027-03-11", startTime: "09:30" });
    tasks.add({ ...base, id: "6", title: "Buscar referencias" });
    tasks.add({ ...base, id: "7", title: "Confirmar imprenta", projectId: "b", status: "Hecha",
      completedAt: new Date(2027, 2, 10, 8).toISOString(), endDate: "2027-03-11" });
    tasks.add({ ...base, id: "8", title: "Tarea archivada", archived: true, endDate: "2027-03-10" });
    tasks.add({ ...base, id: "9", title: "Proyecto archivado", projectId: "c", endDate: "2027-03-10" });
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
    });
    db.close();
  });
  await page.goto("/");
  await expect(cards(page)).toHaveCount(4);
});

async function pick(page: Page, title: string) {
  await button(page, "Añadir a Mi día").click();
  await page.getByRole("dialog").getByRole("button", { name: new RegExp(title) }).click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
}

async function reschedule(page: Page, date: string) {
  await task(page, "Preparar portada").click();
  await page.getByLabel("Fecha de finalización").fill(date);
  await button(page, "Guardar cambios").click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
}

test("5.1 combina proyectos y adelanta la tarea del viernes sin duplicar ni reprogramar", async ({ page }) => {
  await expect(group(page, "Vencidas")).toContainText("Corregir el índice");
  await expect(group(page, "Para hoy")).toContainText("Estudio");
  await expect(group(page, "Completadas")).toContainText("Confirmar imprenta");
  await pick(page, "Preparar portada");
  await expect(group(page, "Añadidas manualmente")).toContainText("Revista Forma");
  await page.reload();
  await expect(task(page, "Preparar portada")).toHaveCount(1);
  await task(page, "Preparar portada").click();
  await expect(page.getByLabel("Fecha de finalización")).toHaveValue("2027-03-12");
  await button(page, "Cancelar").click();
  await button(page, "Quitar de Mi día · Preparar portada").click();
  await expect(task(page, "Preparar portada")).toHaveCount(0);
  await go(page, "Revista Forma");
  await button(page, "Añadir a Mi día · Preparar portada").click();
  await expect(button(page, "Quitar de Mi día · Preparar portada")).toBeVisible();
  await go(page, "Mi día");
  await reschedule(page, "2027-03-10");
  await expect(group(page, "Para hoy")).toContainText("Preparar portada");
  await expect(task(page, "Preparar portada")).toHaveCount(1);
  await page.getByLabel("Estado de Preparar portada").selectOption("Hecha");
  await expect(group(page, "Completadas")).toContainText("Preparar portada");
  await expect(task(page, "Preparar portada")).toHaveCount(1);
});

test("5.2 a medianoche se recalcula la selección, también al recargar", async ({ page }) => {
  await pick(page, "Preparar portada");
  await pick(page, "Buscar referencias");
  await expect(cards(page)).toHaveCount(6);
  await page.clock.fastForward(15 * 3600000);
  await expect(group(page, "Añadidas manualmente")).toHaveCount(0);
  await expect(group(page, "Para hoy")).toContainText("Reunión de equipo");
  await expect(group(page, "Vencidas")).toContainText("Revisar ilustraciones");
  await expect(group(page, "Completadas")).toHaveCount(0);
  await page.reload();
  await expect(cards(page)).toHaveCount(4);
  await expect(task(page, "Preparar portada")).toHaveCount(0);
  await go(page, "Revista Forma");
  await expect(page.getByLabel("Estado de Preparar portada")).toHaveValue("Pendiente");
  await task(page, "Preparar portada").click();
  await expect(page.getByLabel("Fecha de finalización")).toHaveValue("2027-03-12");
});

test("5.3 Próximas cruza proyectos y excluye las terminadas y las que no tienen fecha", async ({ page }) => {
  await go(page, "Próximas");
  await expect(cards(page)).toHaveCount(2);
  await expect(cards(page).first()).toContainText("Reunión de equipo");
  await expect(cards(page).last()).toContainText("Preparar portada");
  await reschedule(page, "2027-03-10");
  await expect(cards(page)).toHaveCount(1);
  await go(page, "Mi día");
  await expect(group(page, "Para hoy")).toContainText("Preparar portada");
});

test("5.4 tres escalas conservan intervalos, fechas sin hora y el alcance del proyecto", async ({ page }) => {
  await go(page, "Calendario");
  for (const scale of ["Mes", "Semana", "Día"]) {
    await button(page, scale).click();
    const timed = task(page, "Revisar ilustraciones");
    await expect(timed).toContainText("14:00");
    await expect(timed).toContainText("16:00");
    await expect(task(page, "Enviar textos")).not.toContainText("00:00");
    const wednesday = page.getByRole("region", { name: /miércoles, 10 de marzo de 2027/i });
    await expect(wednesday).toContainText("Enviar textos");
    await expect(wednesday).toContainText("Revisar ilustraciones");
    await expect(task(page, "Buscar referencias")).toHaveCount(0);
    await expect(task(page, "Tarea archivada")).toHaveCount(0);
    await expect(task(page, "Proyecto archivado")).toHaveCount(0);
    await button(page, "Periodo siguiente").click();
    await expect(timed).toHaveCount(0);
    const next = scale === "Mes" ? /abril de 2027/i : scale === "Semana" ? /15.*21 de marzo de 2027/i : /11 de marzo de 2027/i;
    await expect(page.getByRole("heading", { name: next }).first()).toBeVisible();
    await button(page, "Periodo anterior").click();
    await expect(timed).toBeVisible();
    await expect(wednesday).toContainText("Enviar textos");
    await button(page, "Hoy").click();
  }
  await page.getByRole("combobox", { name: "Proyecto", exact: true }).selectOption("a");
  await expect(task(page, "Revisar ilustraciones")).toHaveCount(0);
  await expect(cards(page)).toHaveCount(1);
  await button(page, "Mes").click();
  await expect(cards(page)).toHaveCount(3);
  await page.setViewportSize({ width: 320, height: 780 });
  await page.getByRole("button", { name: /12 de marzo de 2027 · 1 tarea/ }).press("Enter");
  await expect(page.getByRole("heading", { name: "12 de marzo de 2027", exact: true })).toBeFocused();
  await expect(button(page, "Día")).toHaveAttribute("aria-pressed", "true");
  await expect(task(page, "Preparar portada")).toBeVisible();
  for (const scale of ["Día", "Semana", "Mes"]) {
    await button(page, scale).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  }
});

test("5.5 filtra, cambia estado, reprograma, archiva y restaura el mismo registro en cinco vistas", async ({ page }) => {
  await pick(page, "Preparar portada");
  const title = "Preparar portada";
  const views = ["Mi día", "Próximas", "Calendario", "Revista Forma", "Lista"];
  async function visit(view: string) {
    if (view === "Lista") await button(page, "Lista").click();
    else await go(page, view);
  }
  for (const view of views) {
    await visit(view);
    if (view !== "Lista") await button(page, "Filtros").click();
    await page.getByLabel("Buscar tareas").fill("PORTA");
    await page.getByRole("combobox", { name: "Prioridad", exact: true }).selectOption("Alta");
    await page.getByRole("combobox", { name: "Etiqueta", exact: true }).selectOption("x");
    const due = page.getByRole("combobox", { name: "Vencimiento", exact: true });
    await due.selectOption("Hoy");
    await expect(cards(page)).toHaveCount(0);
    await due.selectOption("Próximas");
    await expect(cards(page)).toHaveCount(1);
    const state = page.getByLabel("Estado de " + title);
    if (view === "Mi día") await state.selectOption("En curso");
    await expect(state).toHaveValue("En curso");
    await button(page, "Limpiar filtros").click();
  }
  await go(page, "Próximas");
  await reschedule(page, "2027-03-10");
  await expect(task(page, title)).toHaveCount(0);
  await go(page, "Calendario");
  await button(page, "Día").click();
  await expect(task(page, title)).toBeVisible();
  await button(page, "Archivar tarea " + title).click();
  await button(page, "Archivar").click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
  for (const view of views) {
    await visit(view);
    await expect(task(page, title)).toHaveCount(0);
  }
  await go(page, "Archivados");
  await button(page, "Restaurar tarea " + title).click();
  await button(page, "Restaurar").click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await page.reload();
  for (const view of views) {
    await visit(view);
    await expect(task(page, title)).toHaveCount(view === "Próximas" ? 0 : 1);
    if (view !== "Próximas") await expect(page.getByLabel("Estado de " + title)).toHaveValue("En curso");
  }
});
