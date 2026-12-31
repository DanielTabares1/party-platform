import { Room, type Client } from "@colyseus/core";
import type { PartyRoomState } from "@party/contracts";
import { PartyRoom } from "./party-room.ts";
import type { RoomCodeRegistry } from "./room-codes.ts";
import {
  PartyRoomNetworkState,
  type PartyRoomNetworkStateInstance,
} from "./party-room-state.ts";

const HOST_CLOSE_MESSAGE = "host:close";

export class ColyseusPartyRoom extends Room<{
  state: PartyRoomNetworkStateInstance;
}> {
  readonly #roomCodes: RoomCodeRegistry | undefined;
  state = new PartyRoomNetworkState();
  #domain: PartyRoom | undefined;
  #hostSessionId: string | undefined;
  #closed = false;

  constructor(roomCodes?: RoomCodeRegistry) {
    super();
    this.#roomCodes = roomCodes;
  }

  async onCreate() {
    try {
      this.#domain = new PartyRoom();
      const roomId = this.#domain.snapshot().id;
      const code = this.#roomCodes?.register(this.roomId);
      this.state.id = roomId;
      this.state.code = code ?? "";
      this.maxClients = 1;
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
    } catch (error) {
      this.#roomCodes?.release(this.roomId);
      throw error;
    }
  }

  onAuth(client: Client) {
    if (this.#closed || this.#hostSessionId !== undefined) return false;
    this.#hostSessionId = client.sessionId;
    return true;
  }

  onJoin() {
    this.syncPublicState();
  }

  async onLeave(client: Client) {
    if (client.sessionId === this.#hostSessionId) {
      await this.closeRoom();
    }
  }

  onDispose() {
    this.#roomCodes?.release(this.roomId);
    this.#domain?.close();
    this.#closed = true;
  }

  private async closeRoom() {
    if (this.#closed) return;
    this.#closed = true;
    this.#domain?.close();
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
    void this.setMetadata({
      status: snapshot.status,
      playerCount: snapshot.players.length,
      maxPlayers: 16,
    });
  }
}
