import { Room, ServerError, type Client } from "@colyseus/core";
import { randomUUID } from "node:crypto";
import type { PartyRoomState } from "@party/contracts";
import { isAvatarConfig, normalizeNickname, PartyRoom } from "./party-room.ts";
import type { RoomCodeRegistry } from "./room-codes.ts";
import { ControllerInputRegistry } from "./controller-input-registry.ts";
import {
  PartyRoomNetworkState,
  type PartyRoomNetworkStateInstance,
  PublicPlayerNetworkState,
} from "./party-room-state.ts";

const HOST_CLOSE_MESSAGE = "host:close";
const PLAYER_IDENTITY_REQUEST = "player:identify";
const PLAYER_AVATAR_UPDATE = "player:avatar:update";
const CONTROLLER_INPUT = "controller:input";

export class ColyseusPartyRoom extends Room<{
  state: PartyRoomNetworkStateInstance;
}> {
  readonly #roomCodes: RoomCodeRegistry | undefined;
  state = new PartyRoomNetworkState();
  #domain: PartyRoom | undefined;
  #hostSessionId: string | undefined;
  #hostConnected = true;
  readonly #reconnectionGracePeriodSeconds: number;
  #closed = false;
  readonly #playerBySession = new Map<string, string>();
  readonly #controllerInputs: ControllerInputRegistry;

  constructor(
    roomCodes?: RoomCodeRegistry,
    reconnectionGracePeriodSeconds = 30,
    controllerInputs = new ControllerInputRegistry(),
  ) {
    super();
    this.#roomCodes = roomCodes;
    this.#reconnectionGracePeriodSeconds = reconnectionGracePeriodSeconds;
    this.#controllerInputs = controllerInputs;
  }

  async onCreate() {
    try {
      this.#domain = new PartyRoom();
      const roomId = this.#domain.snapshot().id;
      const code = this.#roomCodes?.register(this.roomId);
      this.state.id = roomId;
      this.state.code = code ?? "";
      this.maxClients = 17;
      await this.setPrivate(true);
      await this.setMetadata({
        status: "LOBBY",
        playerCount: 0,
        maxPlayers: 16,
      });

      this.onMessage(HOST_CLOSE_MESSAGE, (client) => {
        if (client.sessionId !== this.#hostSessionId || this.#closed) return;
        void this.closeRoom();
      });
      this.onMessage(PLAYER_IDENTITY_REQUEST, (client) => {
        const playerId = this.#playerBySession.get(client.sessionId);
        const player = this.#domain
          ?.snapshot()
          .players.find(({ id }) => id === playerId);
        if (player)
          client.send("player:identity", {
            id: player.id,
            nickname: player.nickname,
          });
      });
      this.onMessage(PLAYER_AVATAR_UPDATE, (client, payload: unknown) => {
        const playerId = this.#playerBySession.get(client.sessionId);
        if (
          !playerId ||
          this.#closed ||
          this.#domain?.snapshot().status !== "LOBBY"
        )
          return;
        if (!isAvatarConfig(payload)) {
          client.send("player:avatar:result", {
            ok: false,
            error: "INVALID_AVATAR",
          });
          return;
        }
        this.#domain.setPlayerAvatar(playerId, payload);
        client.send("player:avatar:result", { ok: true });
        this.syncPublicState();
      });
      this.onMessage(CONTROLLER_INPUT, (client, payload: unknown) => {
        const playerId = this.#playerBySession.get(client.sessionId);
        if (
          !playerId ||
          this.#closed ||
          this.#domain?.snapshot().status !== "LOBBY"
        )
          return;
        this.#controllerInputs.accept(playerId, payload);
      });
    } catch (error) {
      this.#roomCodes?.release(this.roomId);
      throw error;
    }
  }

  onAuth(client: Client, options: unknown) {
    if (this.#closed || !this.#domain) {
      throw new ServerError(4403, "ROOM_CLOSED");
    }
    if (this.#hostSessionId === undefined) {
      if (isRecord(options) && ("code" in options || "nickname" in options)) {
        throw new ServerError(4403, "UNAUTHORIZED_ADMISSION");
      }
      this.#hostSessionId = client.sessionId;
      return { role: "host" as const };
    }

    if (!this.#hostConnected) throw new ServerError(4403, "HOST_DISCONNECTED");

    if (!isRecord(options) || typeof options.code !== "string") {
      throw new ServerError(4403, "UNAUTHORIZED_ADMISSION");
    }
    let roomId: string | undefined;
    try {
      roomId = this.#roomCodes?.resolve(options.code);
    } catch {
      throw new ServerError(4400, "INVALID_ROOM_CODE");
    }
    if (!roomId) throw new ServerError(4404, "ROOM_NOT_FOUND");
    if (roomId !== this.roomId) {
      throw new ServerError(4403, "UNAUTHORIZED_ADMISSION");
    }
    if (!this.#hostConnected) throw new ServerError(4403, "HOST_DISCONNECTED");
    if (typeof options.nickname !== "string") {
      throw new ServerError(4400, "INVALID_NICKNAME");
    }
    const nickname = normalizeNickname(options.nickname);
    if (!nickname) throw new ServerError(4400, "INVALID_NICKNAME");
    if (this.#domain.snapshot().players.length >= 16) {
      throw new ServerError(4409, "ROOM_FULL");
    }
    return { role: "player" as const, id: randomUUID(), nickname };
  }

  onJoin(client: Client, _options: unknown, auth: unknown) {
    if (isPlayerAuth(auth)) {
      try {
        this.#domain?.addPlayer(auth.id, auth.nickname);
      } catch {
        throw new ServerError(4409, "ROOM_FULL");
      }
      this.#playerBySession.set(client.sessionId, auth.id);
      this.#controllerInputs.addPlayer(auth.id);
    }
    this.syncPublicState();
  }

  onDrop(client: Client) {
    if (this.#closed) return;
    if (client.sessionId === this.#hostSessionId) {
      this.#hostConnected = false;
      this.#roomCodes?.setAdmissionAvailable(this.roomId, false);
      this.syncPublicState();
      void this.allowReconnection(
        client,
        this.#reconnectionGracePeriodSeconds,
      ).catch(() => this.closeRoom());
      return;
    }
    const playerId = this.#playerBySession.get(client.sessionId);
    if (!playerId) return;
    this.#domain?.setPlayerConnected(playerId, false);
    this.#controllerInputs.disconnect(playerId);
    this.syncPublicState();
    void this.allowReconnection(
      client,
      this.#reconnectionGracePeriodSeconds,
    ).catch(() => {
      // Colyseus calls onLeave after the expired reservation releases the player.
    });
  }

  onReconnect(client: Client) {
    if (client.sessionId === this.#hostSessionId) {
      this.#hostConnected = true;
      this.#roomCodes?.setAdmissionAvailable(this.roomId, true);
    } else {
      const playerId = this.#playerBySession.get(client.sessionId);
      if (playerId) {
        this.#domain?.setPlayerConnected(playerId, true);
        this.#controllerInputs.reconnect(playerId);
      }
    }
    this.syncPublicState();
  }

  async onLeave(client: Client) {
    const playerId = this.#playerBySession.get(client.sessionId);
    if (playerId) {
      this.#playerBySession.delete(client.sessionId);
      this.#controllerInputs.removePlayer(playerId);
      this.#domain?.removePlayer(playerId);
      this.syncPublicState();
      return;
    }
    if (client.sessionId === this.#hostSessionId) {
      await this.closeRoom();
    }
  }

  onDispose() {
    this.#roomCodes?.release(this.roomId);
    this.#domain?.close();
    this.#closed = true;
    this.#controllerInputs.clear();
  }

  private async closeRoom() {
    if (this.#closed) return;
    this.#closed = true;
    this.#controllerInputs.clear();
    this.#domain?.close();
    this.#roomCodes?.release(this.roomId);
    this.state.status = "CLOSED";
    await this.setMetadata({
      status: "CLOSED",
      playerCount: 0,
      maxPlayers: 16,
    });
    await this.lock();
    await this.disconnect();
  }

  private syncPublicState() {
    const snapshot: PartyRoomState | undefined = this.#domain?.snapshot();
    if (!snapshot) return;
    this.state.id = snapshot.id;
    this.state.status = snapshot.status;
    this.state.playerCount = snapshot.players.length;
    this.state.maxPlayers = 16;
    this.state.hostConnected = this.#hostConnected;
    this.state.players.clear();
    for (const player of snapshot.players) {
      const publicPlayer = new PublicPlayerNetworkState();
      publicPlayer.id = player.id;
      publicPlayer.nickname = player.nickname;
      publicPlayer.connected = player.connected;
      publicPlayer.avatar.color = player.avatar.color;
      publicPlayer.avatar.body = player.avatar.body;
      publicPlayer.avatar.eyes = player.avatar.eyes;
      publicPlayer.avatar.mouth = player.avatar.mouth;
      this.state.players.push(publicPlayer);
    }
    void this.setMetadata({
      status: snapshot.status,
      playerCount: snapshot.players.length,
      maxPlayers: 16,
    });
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isPlayerAuth(
  value: unknown,
): value is { role: "player"; id: string; nickname: string } {
  return (
    isRecord(value) &&
    value.role === "player" &&
    typeof value.id === "string" &&
    typeof value.nickname === "string"
  );
}
