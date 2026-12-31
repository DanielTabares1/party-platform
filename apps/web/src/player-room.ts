import { Client, type Room } from "@colyseus/sdk";
import type {
  AvatarConfig,
  Player,
  PublicPartyRoomState,
} from "@party/contracts";
import {
  clearRecovery,
  configureRoomReconnection,
  RECOVERY_MAX_ATTEMPTS,
  readRecovery,
  recoveryRetryDelay,
  writeRecovery,
} from "./session-recovery.ts";

export type PlayerRoomStatus =
  | {
      kind: "connected";
      room: PublicPartyRoomState;
      player: Player;
      avatarError?: string;
    }
  | { kind: "closed" }
  | { kind: "disconnected" }
  | { kind: "reconnecting"; player?: Player }
  | { kind: "expired" }
  | { kind: "error"; message: string };
export type PlayerRoomUpdate = (status: PlayerRoomStatus) => void;
const codePattern = /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/;
export function normalizeJoinInput(code: string, nickname: string) {
  const normalizedCode = code.trim().toUpperCase();
  const normalizedNickname = nickname.trim();
  return {
    code: normalizedCode,
    nickname: normalizedNickname,
    codeError: codePattern.test(normalizedCode)
      ? undefined
      : "Escribe un c�digo v�lido de 6 caracteres.",
    nicknameError: !normalizedNickname
      ? "Escribe tu apodo."
      : [...normalizedNickname].length > 20
        ? "El apodo puede tener hasta 20 caracteres."
        : undefined,
  };
}
const serverErrors: Record<string, string> = {
  INVALID_ROOM_CODE: "El c�digo no es v�lido. Revisa los 6 caracteres.",
  ROOM_NOT_FOUND: "No encontramos esa sala. Pide al anfitri�n un c�digo nuevo.",
  ROOM_CLOSED: "La sala ya se cerr�. Vuelve al men� para intentarlo de nuevo.",
  ROOM_FULL: "La sala est� llena. Pide al anfitri�n que cree otra.",
  INVALID_NICKNAME:
    "Ese apodo no es v�lido. Prueba con uno de hasta 20 caracteres.",
  UNAUTHORIZED_ADMISSION:
    "No se pudo autorizar tu entrada. Comprueba el c�digo e int�ntalo otra vez.",
  HOST_DISCONNECTED:
    "El anfitri�n perdi� la conexi�n. P�dele que vuelva a conectarse.",
};
export function admissionErrorMessage(code: string) {
  return (
    serverErrors[code] ??
    "No se pudo conectar con la sala. Revisa tu conexi�n e int�ntalo otra vez."
  );
}
type Reservation = Parameters<Client["consumeSeatReservation"]>[0];
type Identity = Pick<Player, "id" | "nickname">;

export function createPlayerRoom(
  endpoint: string,
  code: string,
  nickname: string,
  update: PlayerRoomUpdate,
) {
  const server = endpoint.replace(/\/$/, "");
  const stored = readRecovery("player", server);
  let active = true,
    disposed = false,
    identity: Identity | undefined;
  let room: Room<"party", PublicPartyRoomState> | undefined;
  let abort: AbortController | undefined;
  let resolveReady: (() => void) | undefined,
    rejectReady: ((error: unknown) => void) | undefined;
  const ready = new Promise<void>((resolve, reject) => {
    resolveReady = resolve;
    rejectReady = reject;
  });
  const publish = () => {
    if (!active || !room || !identity) return;
    const player = room.state.players.find(({ id }) => id === identity?.id);
    if (player) {
      writeRecovery({
        role: "player",
        endpoint: server,
        token: room.reconnectionToken,
        code: room.state.code,
        nickname: player.nickname,
        playerId: player.id,
        avatar: player.avatar,
      });
      update({ kind: "connected", room: room.state, player });
    }
    resolveReady?.();
  };
  const attach = (connected: Room<"party", PublicPartyRoomState>) => {
    room = connected;
    configureRoomReconnection(connected);
    connected.onMessage<Identity>("player:identity", (value) => {
      if (typeof value?.id !== "string" || typeof value.nickname !== "string")
        return;
      if (stored?.playerId && value.id !== stored.playerId) {
        clearRecovery("player", server);
        void connected.leave();
        return;
      }
      identity = value;
      writeRecovery({
        role: "player",
        endpoint: server,
        token: connected.reconnectionToken,
        code: connected.state.code,
        nickname: value.nickname,
        playerId: value.id,
      });
      publish();
    });
    connected.onMessage<{ ok?: boolean }>("player:avatar:result", (result) => {
      if (!active || !identity) return;
      const player = connected.state.players.find(
        ({ id }) => id === identity?.id,
      );
      if (player)
        update({
          kind: "connected",
          room: connected.state,
          player,
          avatarError: result.ok
            ? undefined
            : "No se acept� esa configuraci�n. Conservamos tu personaje anterior.",
        });
    });
    connected.onStateChange(() => {
      if (connected.state.status === "CLOSED") {
        clearRecovery("player", server);
        if (active) update({ kind: "closed" });
      } else publish();
    });
    connected.onDrop(() => {
      if (active)
        update({
          kind: "reconnecting",
          player: connected.state.players.find(({ id }) => id === identity?.id),
        });
    });
    connected.onError(() => {
      if (active)
        update({
          kind: "reconnecting",
          player: connected.state.players.find(({ id }) => id === identity?.id),
        });
    });
    connected.onReconnect(() => {
      connected.send("player:identify");
      publish();
    });
    connected.onLeave((code) => {
      clearRecovery("player", server);
      if (active)
        update({
          kind:
            connected.state.status === "CLOSED" || code === 4000
              ? "closed"
              : "expired",
        });
    });
    connected.send("player:identify");
    if (!active) void connected.leave();
    else publish();
  };
  const connect = async () => {
    if (stored) {
      update({ kind: "reconnecting" });
      let error: unknown;
      for (
        let attempt = 0;
        attempt < RECOVERY_MAX_ATTEMPTS && active;
        attempt += 1
      ) {
        try {
          attach(
            await new Client(server).reconnect<PublicPartyRoomState>(
              stored.token,
            ),
          );
          return;
        } catch (failure) {
          error = failure;
          if (attempt + 1 < RECOVERY_MAX_ATTEMPTS)
            await new Promise((resolve) =>
              setTimeout(resolve, recoveryRetryDelay(attempt)),
            );
        }
      }
      clearRecovery("player", server);
      throw error ?? new Error("Recovery cancelled");
    }
    abort = new AbortController();
    const response = await fetch(`${server}/party/join`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ code, nickname }),
      signal: abort.signal,
    });
    if (!active) {
      resolveReady?.();
      return;
    }
    if (!response.ok) {
      const body = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      throw new Error(body.error ?? "admission_failed");
    }
    const reservation = (await response.json()) as Reservation;
    if (!active) {
      resolveReady?.();
      return;
    }
    attach(
      await new Client(server).consumeSeatReservation<PublicPartyRoomState>(
        reservation,
      ),
    );
  };
  void connect().catch((error: unknown) => {
    if (active && (error as { name?: string })?.name !== "AbortError")
      update(
        stored
          ? { kind: "expired" }
          : {
              kind: "error",
              message: admissionErrorMessage(
                error instanceof Error ? error.message : "",
              ),
            },
      );
    if (!active) resolveReady?.();
    else rejectReady?.(error);
  });
  return {
    ready,
    updateAvatar(avatar: AvatarConfig) {
      room?.send("player:avatar:update", avatar);
    },
    leave() {
      clearRecovery("player", server);
      dispose();
    },
    dispose,
  };
  function dispose() {
    if (disposed) return;
    disposed = true;
    active = false;
    abort?.abort();
    if (room) void room.leave();
    else void ready.catch(() => undefined);
  }
}
