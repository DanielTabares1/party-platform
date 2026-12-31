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

test("host route offers explicit room creation and player route renders admission", () => {
  const host = renderRoute("/host");
  assert.match(host, /La pantalla grande te espera\./);
  assert.match(host, /MODO PANTALLA COMPARTIDA/);
  assert.match(host, /Crear sala/);
  assert.match(host, /href="\/"[^>]*>.*Volver al inicio/);

  const player = renderRoute("/join?code=abc234");
  assert.match(player, /Únete a la partida/);
  assert.match(player, /MODO CONTROL/);
  assert.match(player, /Código de sala/);
  assert.match(player, /Tu apodo/);
  assert.match(player, /¡Unirme!/);
  assert.match(player, /value="ABC234"/);
  assert.match(player, /href="\/"[^>]*>.*Volver al inicio/);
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
