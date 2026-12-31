import { Client, type Room } from "@colyseus/sdk";
import type {
  AvatarConfig,
  Player,
  PublicPartyRoomState,
} from "@party/contracts";

export type PlayerRoomStatus =
  | {
      kind: "connected";
      room: PublicPartyRoomState;
      player: Player;
      avatarError?: string;
    }
  | { kind: "closed" }
  | { kind: "disconnected" }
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
      : "Escribe un código válido de 6 caracteres.",
    nicknameError: !normalizedNickname
      ? "Escribe tu apodo."
      : [...normalizedNickname].length > 20
        ? "El apodo puede tener hasta 20 caracteres."
        : undefined,
  };
}

const serverErrors: Record<string, string> = {
  INVALID_ROOM_CODE: "El código no es válido. Revisa los 6 caracteres.",
  ROOM_NOT_FOUND: "No encontramos esa sala. Pide al anfitrión un código nuevo.",
  ROOM_CLOSED: "La sala ya se cerró. Vuelve al menú para intentarlo de nuevo.",
  ROOM_FULL: "La sala está llena. Pide al anfitrión que cree otra.",
  INVALID_NICKNAME:
    "Ese apodo no es válido. Prueba con uno de hasta 20 caracteres.",
  UNAUTHORIZED_ADMISSION:
    "No se pudo autorizar tu entrada. Comprueba el código e inténtalo otra vez.",
  HOST_DISCONNECTED:
    "El anfitrión perdió la conexión. Pídele que vuelva a conectarse.",
};

export function admissionErrorMessage(code: string) {
  return (
    serverErrors[code] ??
    "No se pudo conectar con la sala. Revisa tu conexión e inténtalo otra vez."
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
  let active = true;
  let room: Room<"party", PublicPartyRoomState> | undefined;
  let identity: Identity | undefined;
  let abort: AbortController | undefined;
  let reportedError = false;
  let disposed = false;
  let removeIdentityListener: (() => void) | undefined;
  let connectedRoom: Room<"party", PublicPartyRoomState> | undefined;
  let removeAvatarResultListener: (() => void) | undefined;
  let resolveReady: (() => void) | undefined;
  let rejectReady: ((error: unknown) => void) | undefined;
  const ready = new Promise<void>((resolve, reject) => {
    resolveReady = resolve;
    rejectReady = reject;
  });

  const publish = () => {
    if (!active || !room || !identity) return;
    const player = room.state.players.find(({ id }) => id === identity?.id);
    if (player) update({ kind: "connected", room: room.state, player });
    resolveReady?.();
  };
  const onState = () => {
    if (connectedRoom?.state.status === "CLOSED") update({ kind: "closed" });
    else publish();
  };
  const onError = () => {
    if (active) update({ kind: "disconnected" });
  };
  const onLeave = (code: number) => {
    if (active)
      update({
        kind:
          connectedRoom?.state.status === "CLOSED" || code === 4000
            ? "closed"
            : "disconnected",
      });
  };
  const startRoom = async (reservation: Reservation) => {
    const connected = await new Client(
      endpoint,
    ).consumeSeatReservation<PublicPartyRoomState>(reservation);
    room = connected;
    connectedRoom = connected;
    connected.reconnection.enabled = false;
    removeIdentityListener = connected.onMessage<Identity>(
      "player:identity",
      (value) => {
        if (typeof value?.id !== "string" || typeof value.nickname !== "string")
          return;
        identity = value;
        publish();
      },
    );
    removeAvatarResultListener = connected.onMessage<{ ok?: boolean }>(
      "player:avatar:result",
      (result) => {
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
              : "No se aceptó esa configuración. Conservamos tu personaje anterior.",
          });
      },
    );
    connected.send("player:identify");
    connected.onStateChange(onState);
    connected.onError(onError);
    connected.onLeave(onLeave);
    if (!active) {
      await connected.leave();
      resolveReady?.();
      return;
    }
    publish();
  };

  abort = new AbortController();
  void fetch(`${endpoint.replace(/\/$/, "")}/party/join`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ code, nickname }),
    signal: abort.signal,
  })
    .then(async (response) => {
      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        if (active) {
          reportedError = true;
          update({
            kind: "error",
            message: admissionErrorMessage(body.error ?? ""),
          });
        }
        throw new Error(body.error ?? "admission_failed");
      }
      if (!active) {
        resolveReady?.();
        return;
      }
      await startRoom((await response.json()) as Reservation);
    })
    .catch((error: unknown) => {
      if (
        active &&
        !reportedError &&
        (error as { name?: string })?.name !== "AbortError"
      ) {
        update({
          kind: "error",
          message:
            "No se pudo conectar con la sala. Revisa tu conexión e inténtalo otra vez.",
        });
      }
      if (!active) resolveReady?.();
      else rejectReady?.(error);
    });

  return {
    ready,
    updateAvatar(avatar: AvatarConfig) {
      room?.send("player:avatar:update", avatar);
    },
    leave() {
      dispose();
    },
    dispose,
  };

  function dispose() {
    if (disposed) return;
    disposed = true;
    active = false;
    abort?.abort();
    removeIdentityListener?.();
    removeAvatarResultListener?.();
    if (room) {
      room.onStateChange.remove(onState);
      room.onError.remove(onError);
      room.onLeave.remove(onLeave);
      void room.leave();
    } else void ready.catch(() => undefined);
  }
}
