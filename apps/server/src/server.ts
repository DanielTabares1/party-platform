import {
  createEndpoint,
  createRouter,
  defineRoom,
  defineServer,
} from "@colyseus/core";
import { WebSocketTransport } from "@colyseus/ws-transport";
import type { HealthResponse } from "@party/contracts";
import { SmokeRoom } from "./smoke-room.ts";

export function createAppServer(development = false) {
  return defineServer({
    greet: false,
    transport: new WebSocketTransport(),
    rooms:
      development && process.env.NODE_ENV !== "production"
        ? { smoke: defineRoom(SmokeRoom) }
        : {},
    routes: createRouter({
      health: createEndpoint("/health", { method: "GET" }, async () =>
        Response.json({ status: "ok" } satisfies HealthResponse),
      ),
      root: createEndpoint(
        "/",
        { method: "GET" },
        async () => new Response(null, { status: 404 }),
      ),
    }),
  });
}
