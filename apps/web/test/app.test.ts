import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";

test("the home page renders the platform heading", async (t) => {
  const vite = await createServer({
    server: { middlewareMode: true, hmr: false },
  });
  t.after(() => vite.close());
  const { App } = await vite.ssrLoadModule("/src/App.tsx");
  assert.match(
    renderToStaticMarkup(createElement(App)),
    /<h1 class="app-title">Party <span>Platform<\/span><\/h1>/,
  );
});
