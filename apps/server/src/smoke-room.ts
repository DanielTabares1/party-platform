import { Room } from "@colyseus/core";
import { schema, t } from "@colyseus/schema";
import type { SmokeCommand, SmokeState } from "@party/contracts";

const State = schema({ count: t.number().default(0) });

export class SmokeRoom extends Room<{ state: InstanceType<typeof State> }> {
  state = new State() satisfies SmokeState;

  onCreate() {
    this.onMessage("*", (client, type, value) => {
      const command: SmokeCommand = { type: "increment", value: 1 };
      if (type !== command.type || value !== command.value) {
        client.send("invalid");
        return;
      }
      this.state.count++;
    });
  }
}
