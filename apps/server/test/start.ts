import assert from "node:assert/strict";
import type { TestContext } from "node:test";
import { createAppServer } from "../src/server.ts";
import type { ControllerInputRegistry } from "../src/controller-input-registry.ts";

export async function start(
  t: TestContext,
  development = false,
  reconnectionGracePeriodSeconds = 30,
  createControllerInputRegistry?: () => ControllerInputRegistry,
) {
  const server = createAppServer(
    development,
    reconnectionGracePeriodSeconds,
    false,
    createControllerInputRegistry,
  );
  t.after(() => server.gracefullyShutdown(false));
  await server.listen(0, "127.0.0.1");
  const address = server.transport.server?.address();
  assert(address && typeof address === "object");
  return `http://127.0.0.1:${address.port}`;
}
