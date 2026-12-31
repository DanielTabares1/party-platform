import { Room, type Client } from "@colyseus/core";
import type { PartyRoomState } from "@party/contracts";
import { PartyRoom } from "./party-room.ts";
import {
  PartyRoomNetworkState,
  type PartyRoomNetworkStateInstance,
} from "./party-room-state.ts";

const HOST_CLOSE_MESSAGE = "host:close";

export class ColyseusPartyRoom extends Room<{
  state: PartyRoomNetworkStateInstance;
}> {
  state = new PartyRoomNetworkState();
  #domain: PartyRoom | undefined;
  #hostSessionId: string | undefined;
  #closed = false;

  async onCreate() {
    this.#domain = new PartyRoom();
    this.state.id = this.#domain.snapshot().id;
    this.maxClients = 1;
    await this.setPrivate(true);
    await this.setMetadata({ status: "LOBBY", playerCount: 0, maxPlayers: 16 });

    this.onMessage(HOST_CLOSE_MESSAGE, (client) => {
      if (client.sessionId !== this.#hostSessionId || this.#closed) return;
      void this.closeRoom();
    });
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
