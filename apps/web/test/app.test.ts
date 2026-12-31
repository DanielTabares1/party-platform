import assert from "node:assert/strict";
import test, { after } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { createServer } from "vite";

const vite = await createServer({
  server: { middlewareMode: true, hmr: false },
});
const { App } = await vite.ssrLoadModule("/src/App.tsx");
after(() => vite.close());

function renderRoute(path: string) {
  return renderToStaticMarkup(
    createElement(MemoryRouter, { initialEntries: [path] }, createElement(App)),
  );
}

test("the home page presents both navigation actions", () => {
  const html = renderRoute("/");
  assert.match(html, /Una pantalla\.<br\/>Toda la <span>fiesta\.<\/span>/);
  assert.match(html, /href="\/host"[^>]*>[\s\S]*Crear partida/);
  assert.match(html, /href="\/join"[^>]*>[\s\S]*Unirse a partida/);
});

test("host and player entry routes explain their unfinished state and return home", () => {
  for (const [path, title, mode] of [
    ["/host", "La pantalla grande te espera.", "MODO PANTALLA COMPARTIDA"],
    ["/join", "Tu teléfono, tu control.", "MODO CONTROL MÓVIL"],
  ]) {
    const html = renderRoute(path);
    assert.ok(html.includes(title));
    assert.ok(html.includes(mode));
    assert.match(html, /estará disponible pronto/);
    assert.match(html, /href="\/"[^>]*>← <span>Volver al inicio<\/span>/);
  }
});

test("unknown routes show a way back to the main menu", () => {
  const html = renderRoute("/no-existe");
  assert.match(html, /RUTA NO ENCONTRADA/);
  assert.match(html, /href="\/"[^>]*>Volver al inicio/);
});

test("development preview stays available on its development route", () => {
  const html = renderRoute("/__dev");
  assert.match(html, /Herramientas de desarrollo/);
  assert.match(html, /Abriendo el preview/);
});
