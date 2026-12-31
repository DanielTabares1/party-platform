import { Client, type Room } from "@colyseus/sdk";
import type { PublicPartyRoomState } from "@party/contracts";
import {
  clearRecovery,
  configureRoomReconnection,
  RECOVERY_MAX_ATTEMPTS,
  readRecovery,
  recoveryRetryDelay,
  writeRecovery,
} from "./session-recovery.ts";

export type HostRoomStatus =
  | { kind: "connected"; room: PublicPartyRoomState }
  | { kind: "closed" }
  | { kind: "disconnected" }
  | { kind: "reconnecting"; code?: string }
  | { kind: "expired" }
  | { kind: "error"; message: string };
export type HostRoomUpdate = (status: HostRoomStatus) => void;

export function createHostRoom(endpoint: string, update: HostRoomUpdate) {
  const server = endpoint.replace(/\/$/, "");
  const stored = readRecovery("host", server);
  let active = true;
  let room: Room<"party", PublicPartyRoomState> | undefined;
  let closing = false;
  let removeListeners: (() => void) | undefined;
  let resolveReady:
    | ((room: Room<"party", PublicPartyRoomState>) => void)
    | undefined;
  let rejectReady: ((error: unknown) => void) | undefined;
  const ready = new Promise<Room<"party", PublicPartyRoomState>>(
    (resolve, reject) => {
      resolveReady = resolve;
      rejectReady = reject;
    },
  );
  const publish = (state: PublicPartyRoomState) => {
    if (!room || typeof state.code !== "string" || state.code.length !== 6)
      return;
    writeRecovery({
      role: "host",
      endpoint: server,
      token: room.reconnectionToken,
      code: state.code,
    });
    if (active) update({ kind: "connected", room: state });
    resolveReady?.(room);
  };
  const attach = (connected: Room<"party", PublicPartyRoomState>) => {
    room = connected;
    if (!active) {
      void connected.leave();
      resolveReady?.(connected);
      return;
    }
    configureRoomReconnection(connected);
    const onDrop = () => {
      if (active) update({ kind: "reconnecting", code: connected.state.code });
    };
    const onReconnect = () => publish(connected.state);
    const onError = () => {
      if (active) update({ kind: "reconnecting", code: connected.state.code });
    };
    const onLeave = (code: number) => {
      const confirmedClosed =
        connected.state.status === "CLOSED" || (closing && code === 4000);
      clearRecovery("host", server);
      if (active) update({ kind: confirmedClosed ? "closed" : "expired" });
    };
    connected.onStateChange(publish);
    connected.onDrop?.(onDrop);
    connected.onReconnect?.(onReconnect);
    connected.onError(onError);
    connected.onLeave(onLeave);
    removeListeners = () => {
      connected.onStateChange.remove(publish);
      connected.onDrop?.remove(onDrop);
      connected.onReconnect?.remove(onReconnect);
      connected.onError.remove(onError);
      connected.onLeave.remove(onLeave);
    };
    publish(connected.state);
  };
  const client = new Client(server);
  const connect = async () => {
    if (stored) {
      update({ kind: "reconnecting", code: stored.code });
      let error: unknown;
      for (
        let attempt = 0;
        attempt < RECOVERY_MAX_ATTEMPTS && active;
        attempt += 1
      ) {
        try {
          attach(await client.reconnect<PublicPartyRoomState>(stored.token));
          return;
        } catch (failure) {
          error = failure;
          if (attempt + 1 < RECOVERY_MAX_ATTEMPTS)
            await new Promise((resolve) =>
              setTimeout(resolve, recoveryRetryDelay(attempt)),
            );
        }
      }
      clearRecovery("host", server);
      throw error ?? new Error("Recovery cancelled");
    }
    attach(await client.create<PublicPartyRoomState>("party"));
  };
  void connect().catch((error: unknown) => {
    if (!active) {
      resolveReady?.(room as Room<"party", PublicPartyRoomState>);
      return;
    }
    if (stored) {
      clearRecovery("host", server);
      update({ kind: "expired" });
    } else
      update({
        kind: "error",
        message:
          "No se pudo crear la sala. Revisa la conexion e intentalo de nuevo.",
      });
    rejectReady?.(error);
  });
  return {
    ready,
    close() {
      if (!room || closing) return;
      closing = true;
      room.send("host:close");
    },
    dispose() {
      active = false;
      removeListeners?.();
      if (room) void room.leave();
      else void ready.catch(() => undefined);
    },
  };
}
