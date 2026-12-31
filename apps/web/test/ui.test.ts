import assert from "node:assert/strict";
import test, { after } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";

const vite = await createServer({
  server: { middlewareMode: true, hmr: false },
});
const { Button, ConnectionStatus, Panel, TextInput } =
  await vite.ssrLoadModule("/src/ui.tsx");
after(() => vite.close());

test("button renders disabled state and reusable styling", () => {
  const html = renderToStaticMarkup(
    createElement(Button, { disabled: true }, "No disponible"),
  );
  assert.match(html, /class="party-button"/);
  assert.match(html, /disabled=""/);
});

test("text input associates its label and accessible error", () => {
  const html = renderToStaticMarkup(
    createElement(TextInput, { label: "Código", error: "Código inválido" }),
  );
  assert.match(html, /<label class="field" for="input-c-digo">/);
  assert.match(html, /aria-invalid="true"/);
  assert.match(html, /aria-describedby="input-c-digo-error"/);
  assert.match(html, /Código inválido/);
});

test("panel and connection status include text and semantic styling", () => {
  const html = renderToStaticMarkup(
    createElement(
      "div",
      null,
      createElement(
        Panel,
        { title: "Sala" },
        createElement("p", null, "Lista"),
      ),
      createElement(ConnectionStatus, { state: "disconnected" }),
    ),
  );
  assert.match(html, /class="party-panel"/);
  assert.match(html, /role="status"/);
  assert.match(html, /Conexión: Desconectado/);
});
