import { Client } from "@colyseus/sdk";
import type { SmokeCommand, SmokeState } from "@party/contracts";

export type SmokeStatus = { count: number; increment: () => void } | string;

// Wait for a previous mount to finish joining and leaving before opening another socket.
let disconnected = Promise.resolve();

export function connectSmoke(
  endpoint: string,
  update: (status: SmokeStatus) => void,
) {
  let active = true;
  const connection = disconnected.then(async () => {
    if (!active) return;
    try {
      const room = await new Client(endpoint).joinOrCreate<SmokeState>("smoke");
      room.reconnection.enabled = false;
      if (active) {
        const increment = () => {
          const command: SmokeCommand = { type: "increment", value: 1 };
          room.send(command.type, command.value);
        };
        room.onStateChange(({ count }) => {
          if (active) update({ count, increment });
        });
        room.onError(() => {
          if (active) update("Connection error");
        });
        room.onLeave(() => {
          if (active) update("Disconnected");
        });
      }
      return room;
    } catch {
      if (active) update("Could not connect to the development server");
    }
  });
  return () => {
    active = false;
    disconnected = connection
      .then(async (room) => {
        await room?.leave();
      })
      .catch(() => console.warn("Could not close the smoke room cleanly"));
  };
}
