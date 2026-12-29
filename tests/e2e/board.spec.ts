import { expect, test, type Page } from "@playwright/test";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const state = (page: Page) => page.getByRole("combobox", { name: "Estado de Portada" });
const lane = (page: Page, name: string) => page.getByRole("region", { name, exact: true });
const cards = (page: Page) => page.getByRole("button", { name: /^Editar tarea / });

test.beforeEach(async ({ page }) => {
  // La ruta de ejemplo deja intacta la base de datos de este contexto.
  await page.goto("/ejemplo");
  await page.evaluate(() => new Promise<void>((resolve, reject) => {
    const request = indexedDB.open("focus-suite", 2);
    request.onupgradeneeded = () => {
      const projects = request.result.createObjectStore("projects", { keyPath: "id" });
      const tasks = request.result.createObjectStore("tasks", { keyPath: "id" });
      projects.add({ id: "a", name: "Diseño", icon: "book", color: "Azul", archived: false });
      projects.add({ id: "b", name: "Trabajo", icon: "briefcase", color: "Verde", archived: false });
      const base = { description: "", archived: false, startDate: "", startTime: "", endTime: "", endDate: "",
        status: "Pendiente", projectId: "a", priority: "Alta" };
      tasks.add({ ...base, id: "p", title: "Portada" });
      tasks.add({ ...base, id: "a", title: "Informe inicial", endDate: "2028-02-28", status: "En curso" });
      tasks.add({ ...base, id: "b", title: "Informe final", endDate: "2028-02-29" });
      tasks.add({ ...base, id: "c", title: "Índice", endDate: "2028-03-01", description: "Informe", priority: "Media" });
      tasks.add({ ...base, id: "d", title: "Informe externo", projectId: "b" });
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => { request.result.close(); resolve(); };
  }));
  await page.goto("/#proyecto-a");
  await expect(cards(page)).toHaveCount(4);
});

test("4.1 migra v2 y recorre las seis transiciones por arrastre y selector", async ({ page }) => {
  const order = ["En curso", "Hecha", "Pendiente", "Hecha", "En curso", "Pendiente"];
  for (const method of ["arrastre", "selector"]) {
    for (const status of order) {
      const target = lane(page, status);
      if (method === "arrastre") await button(page, "Editar tarea Portada").dragTo(target);
      else await state(page).selectOption(status);
      await expect(target.getByLabel("Estado de Portada")).toHaveValue(status);
      await expect(cards(page)).toHaveCount(4);
      if (status === "Hecha") {
        await page.reload();
        await expect(state(page)).toHaveValue(status);
      }
    }
  }
});

test("4.1 reabre con teclado, mantiene el foco y permite mover en móvil", async ({ page }) => {
  await state(page).focus();
  await page.keyboard.press("End");
  await expect(state(page)).toHaveValue("Hecha");
  await expect(state(page)).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(state(page)).toHaveValue("En curso");
  await page.setViewportSize({ width: 360, height: 780 });
  await page.reload();
  await expect(state(page)).toHaveValue("En curso");
  await state(page).selectOption("Pendiente");
  await expect(lane(page, "Pendiente").getByLabel("Estado de Portada")).toBeVisible();
  await button(page, "Filtros").click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test("4.1 un fallo de escritura conserva la columna y ofrece reintento", async ({ page }) => {
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function () {
      IDBObjectStore.prototype.put = put;
      throw new DOMException("Sin espacio", "QuotaExceededError");
    };
  });
  await state(page).selectOption("Hecha");
  await expect(page.getByRole("main").getByRole("alert")).toContainText("No se pudo mover");
  await expect(state(page)).toHaveValue("Pendiente");
  await button(page, "Reintentar").click();
  await expect(state(page)).toHaveValue("Hecha");
  await page.reload();
  await expect(state(page)).toHaveValue("Hecha");
});

test("4.2 lista ordenable, edición y archivo reversible comparten los registros", async ({ page }) => {
  await button(page, "Lista").click();
  await page.getByLabel("Ordenar por").selectOption("Título");
  await expect(cards(page).first()).toContainText("Índice");
  await page.getByLabel("Ordenar por").selectOption("Vencimiento");
  await expect(cards(page).first()).toContainText("Informe inicial");
  await expect(cards(page).last()).toContainText("Portada");
  await state(page).selectOption("Hecha");
  await expect(state(page)).toHaveValue("Hecha");
  await button(page, "Editar tarea Portada").click();
  await page.getByRole("dialog").getByLabel("Título").fill("Nueva portada");
  await button(page, "Guardar cambios").click();
  await button(page, "Kanban").click();
  await expect(lane(page, "Hecha").getByLabel("Estado de Nueva portada")).toBeVisible();
  await expect(cards(page)).toHaveCount(4);
  await button(page, "Archivar tarea Nueva portada").click();
  await button(page, "Archivar").click();
  await expect(cards(page)).toHaveCount(3);
  await page.getByRole("link", { name: "Archivados", exact: true }).click();
  await button(page, "Restaurar tarea Nueva portada").click();
  await button(page, "Restaurar").click();
  await page.getByRole("link", { name: "Diseño", exact: true }).click();
  await expect(lane(page, "Hecha").getByLabel("Estado de Nueva portada")).toBeVisible();
  await expect(cards(page)).toHaveCount(4);
});

test("4.3 etiquetas visibles y reutilizadas entre proyectos con filtros simultáneos", async ({ page }) => {
  await page.clock.setFixedTime(new Date(2028, 1, 29, 12));
  await page.getByRole("link", { name: "Etiquetas", exact: true }).click();
  for (const [name, color] of [["Lectura", "Azul"], ["Clase", "Verde"]]) {
    await page.getByLabel("Nombre de la etiqueta").fill(name);
    await page.getByRole("radio", { name: color }).check();
    await button(page, "Crear etiqueta").click();
    await expect(page.getByText(name, { exact: true })).toBeVisible();
  }
  for (const [project, title] of [["Diseño", "Informe final"], ["Trabajo", "Informe externo"]]) {
    await page.getByRole("link", { name: project, exact: true }).click();
    const edit = button(page, "Editar tarea " + title);
    await edit.click();
    await page.getByRole("checkbox", { name: "Lectura" }).check();
    await page.getByRole("checkbox", { name: "Clase" }).check();
    await button(page, "Guardar cambios").click();
    await expect(edit).toContainText("Lectura");
    await expect(edit).toContainText("Clase");
    await page.reload();
    await button(page, "Filtros").click();
    await page.getByLabel("Buscar tareas").fill("forme");
    await page.getByLabel("Prioridad").selectOption("Alta");
    await page.getByRole("combobox", { name: "Etiqueta", exact: true }).selectOption({ label: "Clase" });
    await page.getByLabel("Vencimiento").selectOption(project === "Diseño" ? "Hoy" : "Sin fecha");
    await expect(cards(page)).toHaveCount(1);
    await expect(edit).toBeVisible();
    await button(page, "Lista").click();
    await expect(cards(page)).toHaveCount(1);
    await edit.click();
    await page.getByRole("checkbox", { name: "Lectura" }).uncheck();
    await page.getByRole("checkbox", { name: "Clase" }).uncheck();
    await button(page, "Guardar cambios").click();
    await expect(cards(page)).toHaveCount(0);
    await button(page, "Limpiar filtros").click();
    await expect(edit).not.toContainText("Clase");
    await expect(edit).not.toContainText("Lectura");
  }
});

test("4.4 límites locales, cambio de día y limpieza de búsqueda sin coincidencias", async ({ page }) => {
  await page.clock.install({ time: new Date(2028, 1, 29, 23, 59, 30) });
  await page.reload();
  await button(page, "Filtros").click();
  const due = page.getByLabel("Vencimiento");
  for (const [group, title] of [["Vencidas", "Informe inicial"], ["Hoy", "Informe final"], ["Próximas", "Índice"], ["Sin fecha", "Portada"]]) {
    await due.selectOption(group);
    await expect(cards(page)).toHaveCount(1);
    await expect(cards(page)).toContainText(title);
  }
  await due.selectOption("Hoy");
  await page.getByLabel("Buscar tareas").fill("ForME");
  await page.getByLabel("Prioridad").selectOption("Alta");
  await expect(cards(page)).toContainText("Informe final");
  await page.clock.fastForward(61000);
  await expect(page.getByText("No hay coincidencias con estos filtros.")).toBeVisible();
  await page.getByLabel("Prioridad").selectOption("");
  await expect(cards(page)).toHaveCount(0);
  await page.getByLabel("Buscar tareas").fill("");
  await expect(cards(page)).toContainText("Índice");
  await button(page, "Limpiar filtros").click();
  await expect(cards(page)).toHaveCount(4);
});

test("4.5 dos pestañas completan pasos distintos y la última pide confirmación", async ({ page, context }) => {
  await button(page, "Subtareas de Portada").click();
  for (const text of ["Uno", "Dos"]) {
    await page.getByLabel("Texto de la subtarea").fill(text);
    await button(page, "Añadir").click();
    await expect(page.getByRole("checkbox", { name: text })).toBeVisible();
  }
  const other = await context.newPage();
  await other.goto(page.url());
  await button(other, "Subtareas de Portada").click();
  await page.getByRole("checkbox", { name: "Uno" }).click();
  await expect(page.getByRole("checkbox", { name: "Uno" })).toBeChecked();
  await other.getByRole("checkbox", { name: "Dos" }).click();
  await expect(other.getByRole("dialog")).toContainText("2/2 · 100 %");
  await expect(button(other, "Marcar como hecha")).toBeVisible();
  await other.close();
});

test("4.5–4.6 progreso, edición, eliminación, mantener, cerrar y confirmar", async ({ page }) => {
  const open = button(page, "Subtareas de Portada");
  const dialog = page.getByRole("dialog");
  const input = dialog.getByLabel("Texto de la subtarea");
  await open.click();
  await input.fill("Borrador");
  await button(page, "Añadir").click();
  await button(page, "Editar subtarea Borrador").click();
  await input.fill("Texto");
  await button(page, "Guardar").click();
  await button(page, "Eliminar subtarea Texto").click();
  await expect(dialog.getByRole("checkbox")).toHaveCount(0);
  await expect(dialog).not.toContainText("%");
  for (let i = 1; i <= 5; i++) {
    await input.fill("Paso " + i);
    await button(page, "Añadir").click();
    await expect(dialog.getByRole("checkbox")).toHaveCount(i);
  }
  for (let i = 1; i <= 3; i++) {
    const step = dialog.getByRole("checkbox", { name: "Paso " + i });
    await step.click();
    await expect(step).toBeChecked();
  }
  await expect(dialog).toContainText("3/5 · 60 %");
  await button(page, "Cerrar").click();
  await page.reload();
  await expect(open).toContainText("3/5 · 60 %");
  await expect(state(page)).toHaveValue("Pendiente");
  await open.click();
  await dialog.getByRole("checkbox", { name: "Paso 4" }).click();
  const last = dialog.getByRole("checkbox", { name: "Paso 5" });
  for (const choice of ["Mantener estado", "Escape", "Marcar como hecha"]) {
    await last.click();
    await expect(dialog).toContainText("¿Marcar la tarea como hecha?");
    if (choice === "Escape") await page.keyboard.press("Escape");
    else await button(page, choice).click();
    await expect(dialog).not.toBeVisible();
    await expect(open).toContainText("5/5 · 100 %");
    if (choice !== "Marcar como hecha") {
      await expect(state(page)).toHaveValue("Pendiente");
      await open.click();
      await last.click();
      await expect(last).not.toBeChecked();
    }
  }
  await page.reload();
  await expect(open).toContainText("5/5 · 100 %");
  await expect(state(page)).toHaveValue("Hecha");
  await button(page, "Lista").click();
  await expect(cards(page)).toHaveCount(4);
  await expect(state(page)).toHaveValue("Hecha");
});
