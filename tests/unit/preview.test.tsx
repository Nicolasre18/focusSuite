import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import TaskPreview from "../../src/app/task-preview";

test("el servidor muestra la tarea de ejemplo sin sesión ni servicios externos", () => {
  const html = renderToStaticMarkup(<TaskPreview />);

  expect(html).toContain("Diseñar la portada");
  expect(html).toContain("Los cambios no se guardan");
  expect(html).toContain("Pendiente");
  expect(html).toContain("En curso");
  expect(html).toContain("Hecha");
});
