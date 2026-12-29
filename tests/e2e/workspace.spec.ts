import { expect, test, type Page } from "@playwright/test";

async function openWorkspace(page: Page) {
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Mi día");
  await expect(page.getByRole("button", { name: "Crear proyecto" })).toBeVisible();
}

async function counts(page: Page) {
  return page.evaluate(() => new Promise<number[]>((resolve, reject) => {
    const open = indexedDB.open("focus-suite");
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction(["projects", "tasks"]);
      const projects = tx.objectStore("projects").count();
      const tasks = tx.objectStore("tasks").count();
      tx.oncomplete = () => { db.close(); resolve([projects.result, tasks.result]); };
      tx.onabort = () => reject(tx.error);
    };
  }));
}

test("Mi día abre sin datos y la demostración no escribe en el gestor", async ({ page }) => {
  await openWorkspace(page);
  await expect(page.getByText("Diseñar la portada")).toHaveCount(0);
  expect(await counts(page)).toEqual([0, 0]);
  await page.getByRole("link", { name: "Ver ejemplo" }).click();
  await expect(page).toHaveURL(/\/ejemplo$/);
  await page.getByRole("button", { name: "Hecha" }).click();
  await expect(page.getByRole("status")).toHaveText("Hecha");
  await page.getByRole("link", { name: "Volver a Mi día" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Mi día");
  expect(await counts(page)).toEqual([0, 0]);
});

test("un proyecto se conserva tras cerrar la página y reabrir en el mismo origen", async ({ page, context }) => {
  await openWorkspace(page);
  await page.getByRole("button", { name: "Crear proyecto" }).click();
  const name = page.getByRole("textbox", { name: "Nombre del proyecto" });
  await expect(name).toBeFocused();
  await name.fill("   ");
  await name.press("Enter");
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText("Escribe un nombre");
  await name.fill("  Universidad  ");
  await name.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Universidad");
  await page.close();
  const next = await context.newPage();
  await next.goto("/");
  await next.getByRole("link", { name: "Universidad", exact: true }).click();
  await expect(next.getByRole("heading", { level: 1 })).toHaveText("Universidad");
  expect(await counts(next)).toEqual([1, 0]);
});

test("al actualizar desde la primera versión no se borran los proyectos", async ({ page }) => {
  await page.goto("/ejemplo");
  await page.evaluate(() => new Promise<void>((resolve, reject) => {
    const request = indexedDB.open("focus-suite", 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore("projects", { keyPath: "id" })
        .add({ id: "p1", name: "Proyecto anterior" });
    };
    request.onsuccess = () => { request.result.close(); resolve(); };
    request.onerror = () => reject(request.error);
  }));
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Proyecto anterior", exact: true })).toBeVisible();
  expect(await counts(page)).toEqual([1, 0]);
});

test("un aborto después de escribir conserva el formulario y permite reintentar", async ({ page }) => {
  await openWorkspace(page);
  await page.evaluate(() => {
    const add = IDBObjectStore.prototype.add;
    IDBObjectStore.prototype.add = function (...args) {
      IDBObjectStore.prototype.add = add;
      const request = add.apply(this, args);
      request.onsuccess = () => this.transaction.abort();
      return request;
    };
  });
  await page.getByRole("button", { name: "Crear proyecto" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("textbox", { name: "Nombre del proyecto" }).fill("Personal");
  await dialog.getByRole("button", { name: "Crear proyecto" }).click();
  await expect(dialog.getByRole("alert")).toContainText("No se guardó");
  await expect(dialog.getByRole("textbox", { name: "Nombre del proyecto" })).toHaveValue("Personal");
  await expect(page.getByRole("link", { name: "Personal" })).toHaveCount(0);
  expect(await counts(page)).toEqual([0, 0]);
  await dialog.getByRole("button", { name: "Crear proyecto" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Personal");
  expect(await counts(page)).toEqual([1, 0]);
});

test("un error de apertura se puede recuperar sin inventar datos", async ({ page }) => {
  await page.addInitScript(() => {
    const open = IDBFactory.prototype.open;
    IDBFactory.prototype.open = function (...args) {
      if (args[0] !== "focus-suite") return open.apply(this, args);
      IDBFactory.prototype.open = open;
      throw new DOMException("Almacenamiento bloqueado", "SecurityError");
    };
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "No se pudo abrir el espacio local" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Nuevo proyecto" })).toBeDisabled();
  await page.getByRole("button", { name: "Reintentar" }).click();
  await expect(page.getByRole("button", { name: "Crear proyecto" })).toBeVisible();
  expect(await counts(page)).toEqual([0, 0]);
});

test("navegación entre vistas con teclado y menú móvil", async ({ page }) => {
  await openWorkspace(page);
  await page.getByRole("link", { name: "Calendario" }).press("Enter");
  const heading = page.getByRole("heading", { level: 1 });
  await expect(heading).toHaveText("Calendario");
  await expect(heading).toBeFocused();
  await expect(heading).toHaveCSS("outline-style", "solid");
  await expect(page.getByRole("link", { name: "Calendario" })).toHaveAttribute("aria-current", "page");
  await page.setViewportSize({ width: 320, height: 720 });
  const menu = page.getByRole("button", { name: "Abrir menú" });
  await menu.click();
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await menu.click();
  await page.getByRole("button", { name: "Nuevo proyecto" }).click();
  await page.getByRole("textbox", { name: "Nombre del proyecto" }).fill("Mi proyecto de prueba");
  await page.getByRole("dialog").getByRole("button", { name: "Crear proyecto" }).click();
  await expect(heading).toHaveText("Mi proyecto de prueba");
  await menu.click();
  await page.getByRole("link", { name: "Mi día", exact: true }).click();
  await expect(heading).toHaveText("Mi día");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("un bloqueo entre pestañas mantiene el aviso hasta poder abrir el espacio", async ({ page, context }) => {
  await page.goto("/ejemplo");
  await page.evaluate(() => new Promise<void>((resolve, reject) => {
    const request = indexedDB.open("focus-suite", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("projects", { keyPath: "id" });
    request.onsuccess = () => {
      const db = request.result;
      window.addEventListener("pagehide", () => db.close());
      resolve();
    };
    request.onerror = () => reject(request.error);
  }));
  const other = await context.newPage();
  await other.goto("/");
  await expect(other.getByText("Otra pestaña está usando el espacio local")).toBeVisible();
  await expect(other.getByRole("button", { name: "Nuevo proyecto" })).toBeDisabled();
  await page.close();
  await expect(other.getByRole("button", { name: "Crear proyecto" })).toBeVisible();
  expect(await counts(other)).toEqual([0, 0]);
});

test("cancelar descarta el borrador y el aviso local explica los límites del perfil", async ({ page }) => {
  await openWorkspace(page);
  await page.getByRole("button", { name: "Espacio local", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText("No se sincronizan");
  await page.getByRole("button", { name: "Entendido" }).click();
  const create = page.getByRole("button", { name: "Crear proyecto" });
  await create.click();
  await page.getByRole("textbox", { name: "Nombre del proyecto" }).fill("Descartar");
  await page.keyboard.press("Escape");
  await create.click();
  await expect(page.getByRole("textbox", { name: "Nombre del proyecto" })).toHaveValue("");
});
