import {
  createEndpoint,
  createRouter,
  defineRoom,
  defineServer,
  matchMaker,
} from "@colyseus/core";
import { WebSocketTransport } from "@colyseus/ws-transport";
import type { HealthResponse } from "@party/contracts";
import { ColyseusPartyRoom } from "./colyseus-party-room.ts";
import { SmokeRoom } from "./smoke-room.ts";
import { RoomCodeRegistry } from "./room-codes.ts";
import { normalizeNickname } from "./party-room.ts";
import { ControllerInputRegistry } from "./controller-input-registry.ts";

export function createAppServer(
  development = false,
  reconnectionGracePeriodSeconds = getReconnectionGracePeriod(),
  registerProcessShutdownHandlers = true,
  createControllerInputRegistry: () => ControllerInputRegistry = () =>
    new ControllerInputRegistry(),
) {
  const roomCodes = new RoomCodeRegistry();
  class RegisteredPartyRoom extends ColyseusPartyRoom {
    constructor() {
      super(
        roomCodes,
        reconnectionGracePeriodSeconds,
        createControllerInputRegistry(),
      );
    }
  }

  return defineServer({
    greet: false,
    gracefullyShutdown: registerProcessShutdownHandlers,
    transport: new WebSocketTransport(),
    rooms: {
      party: defineRoom(RegisteredPartyRoom),
      ...(development && process.env.NODE_ENV !== "production"
        ? { smoke: defineRoom(SmokeRoom) }
        : {}),
    },
    routes: createRouter({
      health: createEndpoint("/health", { method: "GET" }, async () =>
        Response.json({ status: "ok" } satisfies HealthResponse),
      ),
      root: createEndpoint(
        "/",
        { method: "GET" },
        async () => new Response(null, { status: 404 }),
      ),
      joinParty: createEndpoint(
        "/party/join",
        { method: "POST" },
        async ({ body }) => {
          if (
            typeof body !== "object" ||
            body === null ||
            !("code" in body) ||
            typeof body.code !== "string"
          ) {
            return Response.json(
              { error: "INVALID_ROOM_CODE" },
              { status: 400 },
            );
          }
          if (
            !("nickname" in body) ||
            typeof body.nickname !== "string" ||
            !normalizeNickname(body.nickname)
          ) {
            return Response.json(
              { error: "INVALID_NICKNAME" },
              { status: 400 },
            );
          }
          let roomId: string | undefined;
          try {
            roomId = roomCodes.resolve(body.code);
          } catch {
            return Response.json(
              { error: "INVALID_ROOM_CODE" },
              { status: 400 },
            );
          }
          if (!roomId) {
            return Response.json({ error: "ROOM_NOT_FOUND" }, { status: 404 });
          }
          if (!roomCodes.isAdmissionAvailable(body.code)) {
            return Response.json(
              { error: "HOST_DISCONNECTED" },
              { status: 503 },
            );
          }
          try {
            const reservation = await matchMaker.joinById(roomId, {
              code: body.code,
              nickname: body.nickname,
            });
            return Response.json(reservation);
          } catch (error) {
            const message = error instanceof Error ? error.message : "";
            const allowed = [
              "ROOM_CLOSED",
              "ROOM_FULL",
              "INVALID_NICKNAME",
              "UNAUTHORIZED_ADMISSION",
              "INVALID_ROOM_CODE",
              "ROOM_NOT_FOUND",
            ];
            const errorCode =
              typeof error === "object" && error !== null && "code" in error
                ? error.code
                : undefined;
            const admissionError =
              allowed.find((code) => message.includes(code)) ??
              (errorCode === 4409 || errorCode === 522
                ? "ROOM_FULL"
                : undefined);
            return Response.json(
              { error: admissionError ?? "UNAUTHORIZED_ADMISSION" },
              { status: admissionError === "ROOM_FULL" ? 409 : 403 },
            );
          }
        },
      ),
    }),
  });
}

function getReconnectionGracePeriod(): number {
  const configured = Number(process.env.PARTY_RECONNECTION_GRACE_SECONDS ?? 30);
  return Number.isFinite(configured) && configured > 0 ? configured : 30;
}
