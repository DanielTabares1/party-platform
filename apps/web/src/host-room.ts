import { Client, type Room } from "@colyseus/sdk";
import type { PublicPartyRoomState } from "@party/contracts";

export type HostRoomStatus =
  | { kind: "connected"; room: PublicPartyRoomState }
  | { kind: "closed" }
  | { kind: "disconnected" }
  | { kind: "error"; message: string };

export type HostRoomUpdate = (status: HostRoomStatus) => void;

export function createHostRoom(endpoint: string, update: HostRoomUpdate) {
  let active = true;
  let room: Room<"party", PublicPartyRoomState> | undefined;
  let closing = false;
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
  const onState = (state: PublicPartyRoomState) => {
    if (typeof state.code !== "string" || state.code.length !== 6) return;
    if (active) update({ kind: "connected", room: state });
    if (room) resolveReady?.(room);
  };
  const onError = () => {
    if (active) update({ kind: "disconnected" });
  };
  const onLeave = () => {
    if (active) update({ kind: closing ? "closed" : "disconnected" });
  };

  const connecting = new Client(endpoint)
    .create<PublicPartyRoomState>("party")
    .then((created) => {
      room = created;
      created.reconnection.enabled = false;
      created.onStateChange(onState);
      created.onError(onError);
      created.onLeave(onLeave);
      if (!active) {
        void created.leave();
        resolveReady?.(created);
      } else onState(created.state);
    })
    .catch((error: unknown) => {
      if (active)
        update({
          kind: "error",
          message:
            "No se pudo crear la sala. Revisa la conexión e inténtalo de nuevo.",
        });
      rejectReady?.(error);
    });
  void connecting;

  return {
    ready,
    close() {
      if (!room || closing) return;
      closing = true;
      room.send("host:close");
    },
    dispose() {
      active = false;
      if (room) {
        room.onStateChange.remove(onState);
        room.onError.remove(onError);
        room.onLeave.remove(onLeave);
        void room.leave();
      } else {
        void ready.catch(() => undefined);
      }
    },
  };
}
