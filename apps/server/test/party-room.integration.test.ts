import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import { Client, type Room } from "@colyseus/sdk";
import type { PublicPartyRoomState } from "@party/contracts";
import { start } from "./start.ts";
import { ControllerInputRegistry } from "../src/controller-input-registry.ts";

function nextState(room: Room<unknown, PublicPartyRoomState>) {
  return new Promise<PublicPartyRoomState>((resolve) =>
    room.onStateChange.once((state) => resolve(state)),
  );
}

function waitForPlayerCount(
  room: Room<unknown, PublicPartyRoomState>,
  count: number,
) {
  return new Promise<PublicPartyRoomState>((resolve) => {
    const check = (state: PublicPartyRoomState) => {
      if (state.playerCount === count) resolve(state);
      else room.onStateChange.once(check);
    };
    check(room.state);
  });
}

function waitForState(
  room: Room<unknown, PublicPartyRoomState>,
  predicate: (state: PublicPartyRoomState) => boolean,
) {
  return new Promise<PublicPartyRoomState>((resolve) => {
    const check = (state: PublicPartyRoomState) => {
      if (predicate(state)) resolve(state);
      else room.onStateChange.once(check);
    };
    check(room.state);
  });
}

function trackRoom<T extends Room<unknown, PublicPartyRoomState>>(
  t: TestContext,
  room: T,
) {
  t.after(async () => {
    await Promise.race([
      room.leave().catch(() => undefined),
      new Promise<void>((resolve) => setTimeout(resolve, 250)),
    ]);
  });
  return room;
}

function avatarOf(player: PublicPartyRoomState["players"][number] | undefined) {
  return player
    ? {
        color: player.avatar.color,
        body: player.avatar.body,
        eyes: player.avatar.eyes,
        mouth: player.avatar.mouth,
      }
    : undefined;
}

test("host creation exposes isolated public state and rejects direct admission", {
  timeout: 10000,
}, async (t) => {
  const endpoint = await start(t);
  const client = new Client(endpoint);
  const first = await client.create<PublicPartyRoomState>("party");
  const second = await new Client(endpoint).create<PublicPartyRoomState>(
    "party",
  );

  const [firstState, secondState] = await Promise.all([
    waitForState(first, (state) => Boolean(state.id)),
    waitForState(second, (state) => Boolean(state.id)),
  ]);
  assert.equal(firstState.status, "LOBBY");
  assert.equal(firstState.playerCount, 0);
  assert.equal(firstState.maxPlayers, 16);
  assert.ok(firstState.id);
  assert.match(firstState.code, /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/);
  assert.match(secondState.code, /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/);
  assert.notEqual(firstState.code, secondState.code);
  assert.notEqual(firstState.id, secondState.id);
  assert.equal("hostId" in firstState, false);

  await assert.rejects(client.joinById<PublicPartyRoomState>(first.roomId));
  await first.leave();
  await second.leave();
});

test("the host can close its own room and the closed room cannot be reused", {
  timeout: 10000,
}, async (t) => {
  const endpoint = await start(t);
  const host = await new Client(endpoint).create<PublicPartyRoomState>("party");
  const state = await nextState(host);
  assert.equal(state.status, "LOBBY");
  const admission = await fetch(`${endpoint}/party/join`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ code: state.code, nickname: "Ada" }),
  });
  const player = await new Client(
    endpoint,
  ).consumeSeatReservation<PublicPartyRoomState>(await admission.json());
  const playerClosed = new Promise<void>((resolve) =>
    player.onLeave.once(() => resolve()),
  );
  host.send("host:close");
  await new Promise<void>((resolve) => host.onLeave.once(() => resolve()));
  await playerClosed;
  await assert.rejects(new Client(endpoint).joinById(host.roomId));
  const closedAdmission = await fetch(`${endpoint}/party/join`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ code: state.code, nickname: "Bea" }),
  });
  assert.equal(closedAdmission.status, 404);

  const nextHost = await new Client(endpoint).create<PublicPartyRoomState>(
    "party",
  );
  const nextRoomState = await nextState(nextHost);
  assert.equal(nextRoomState.status, "LOBBY");
  assert.notEqual(nextRoomState.id, state.id);
  assert.notEqual(nextRoomState.code, state.code);
  await nextHost.leave();
});

test("host disconnection disposes its room", { timeout: 10000 }, async (t) => {
  const endpoint = await start(t);
  const host = await new Client(endpoint).create<PublicPartyRoomState>("party");
  await nextState(host);
  const closed = new Promise<void>((resolve) =>
    host.onLeave.once(() => resolve()),
  );
  await host.leave();
  await closed;

  await assert.rejects(new Client(endpoint).joinById(host.roomId));
  const replacement = await new Client(endpoint).create<PublicPartyRoomState>(
    "party",
  );
  const state = await nextState(replacement);
  assert.equal(state.status, "LOBBY");
  await replacement.leave();
});

test("players retain identity and slot across a temporary disconnect", {
  timeout: 10000,
}, async (t) => {
  const endpoint = await start(t, false, 2);
  const host = await new Client(endpoint).create<PublicPartyRoomState>("party");
  const initial = await nextState(host);
  const admission = await fetch(`${endpoint}/party/join`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ code: initial.code, nickname: "Ada" }),
  });
  const player = await new Client(
    endpoint,
  ).consumeSeatReservation<PublicPartyRoomState>(await admission.json());
  const joined = await nextState(player);
  const playerId = joined.players[0].id;
  const token = player.reconnectionToken;
  player.send("player:avatar:update", {
    color: "lavender",
    body: "bean",
    eyes: "closed",
    mouth: "happy",
  });
  await waitForState(
    host,
    (state) => state.players[0]?.avatar.color === "lavender",
  );
  assert.equal("reconnectionToken" in joined, false);
  player.reconnection.enabled = false;
  const disconnectedState = waitForState(
    host,
    (state) => state.players[0]?.connected === false,
  );
  await player.leave(false);
  const disconnected = await disconnectedState;
  assert.equal(disconnected.players[0].connected, false);

  const unrelatedHost = await new Client(endpoint).create<PublicPartyRoomState>(
    "party",
  );
  await nextState(unrelatedHost);
  const privateToken = token.slice(token.indexOf(":") + 1);
  await assert.rejects(
    new Client(endpoint).reconnect(`${unrelatedHost.roomId}:${privateToken}`),
  );
  await unrelatedHost.leave();

  const recovered = await new Client(endpoint).reconnect<PublicPartyRoomState>(
    token,
  );
  const restored = await waitForState(
    host,
    (state) => state.players[0]?.connected === true,
  );
  assert.equal(restored.players[0].id, playerId);
  assert.equal(restored.players[0].connected, true);
  assert.deepEqual(avatarOf(restored.players[0]), {
    color: "lavender",
    body: "bean",
    eyes: "closed",
    mouth: "happy",
  });
  assert.equal(recovered.roomId, player.roomId);
  await recovered.leave();
  await host.leave();
});

test("controller input is private, authorized, room scoped and reset on recovery", {
  timeout: 10000,
}, async (t) => {
  const registries: ControllerInputRegistry[] = [];
  const endpoint = await start(t, false, 2, () => {
    const registry = new ControllerInputRegistry();
    registries.push(registry);
    return registry;
  });
  const host = await new Client(endpoint).create<PublicPartyRoomState>("party");
  const hostState = await nextState(host);
  const admission = await fetch(`${endpoint}/party/join`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ code: hostState.code, nickname: "Ada" }),
  });
  const player = await new Client(
    endpoint,
  ).consumeSeatReservation<PublicPartyRoomState>(await admission.json());
  const joined = await nextState(player);
  const playerId = joined.players[0].id;
  const state = {
    buttons: { a: "pressed", b: "released", x: "released", y: "released" },
    dpad: { x: 0, y: 0 },
    joystick: { x: 0, y: 0 },
  } as const;

  host.send("controller:input", { sequence: 0, state });
  player.send("controller:input", {
    sequence: 0,
    state,
    forgedPlayerId: "other",
  });
  player.send("controller:input", { sequence: 1, state });
  const registry = registries[0];
  assert(registry);
  await waitUntil(() => registry.snapshot(playerId)?.sequence === 1);
  assert.equal(registry.snapshot(playerId)?.state.buttons.a, "pressed");
  assert.equal(registry.snapshot(playerId)?.sequence, 1);
  assert.equal(joined.players[0].id, playerId);

  const otherHost = await new Client(endpoint).create<PublicPartyRoomState>(
    "party",
  );
  const otherHostState = await nextState(otherHost);
  const otherAdmission = await fetch(`${endpoint}/party/join`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ code: otherHostState.code, nickname: "Bea" }),
  });
  const otherPlayer = await new Client(
    endpoint,
  ).consumeSeatReservation<PublicPartyRoomState>(await otherAdmission.json());
  const otherJoined = await nextState(otherPlayer);
  const otherRegistry = registries[1];
  assert(otherRegistry);
  const otherInput = {
    ...state,
    buttons: { a: "released", b: "pressed", x: "released", y: "released" },
  } as const;
  otherPlayer.send("controller:input", { sequence: 0, state: otherInput });
  await waitUntil(
    () => otherRegistry.snapshot(otherJoined.players[0].id)?.sequence === 0,
  );
  assert.equal(otherRegistry.snapshot(playerId), undefined);
  assert.equal(registry.snapshot(otherJoined.players[0].id), undefined);

  const token = player.reconnectionToken;
  player.reconnection.enabled = false;
  const disconnected = waitUntil(
    () => registry.snapshot(playerId)?.connected === false,
  );
  await player.leave(false);
  await disconnected;
  assert.equal(registry.snapshot(playerId)?.state.buttons.a, "released");
  const recovered = await new Client(endpoint).reconnect<PublicPartyRoomState>(
    token,
  );
  const recoveredState = await nextState(recovered);
  assert.equal(recoveredState.players[0].id, playerId);
  assert.equal(registry.snapshot(playerId)?.sequence, undefined);
  recovered.send("controller:input", { sequence: 0, state });
  await waitUntil(() => registry.snapshot(playerId)?.sequence === 0);
  assert.equal(registry.snapshot(playerId)?.state.buttons.a, "pressed");
  await recovered.leave();
  assert.equal(registry.snapshot(playerId), undefined);
  await host.leave();
  assert.equal(registry.snapshot(playerId), undefined);
  await otherPlayer.leave();
  await otherHost.leave();
  assert.equal(otherRegistry.snapshot(otherJoined.players[0].id), undefined);
});

async function waitUntil(predicate: () => boolean) {
  const deadline = Date.now() + 2000;
  while (!predicate()) {
    if (Date.now() >= deadline) throw new Error("Timed out waiting for state");
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
}

test("only one concurrent recovery can claim a disconnected player session", {
  timeout: 10000,
}, async (t) => {
  const endpoint = await start(t, false, 2);
  const host = await new Client(endpoint).create<PublicPartyRoomState>("party");
  const initial = await nextState(host);
  const admission = await fetch(`${endpoint}/party/join`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ code: initial.code, nickname: "Ada" }),
  });
  const player = await new Client(
    endpoint,
  ).consumeSeatReservation<PublicPartyRoomState>(await admission.json());
  await nextState(player);
  const token = player.reconnectionToken;
  player.reconnection.enabled = false;
  const disconnected = waitForState(
    host,
    (state) => state.players[0]?.connected === false,
  );
  await player.leave(false);
  await disconnected;

  const attempts = await Promise.allSettled([
    new Client(endpoint).reconnect<PublicPartyRoomState>(token),
    new Client(endpoint).reconnect<PublicPartyRoomState>(token),
  ]);
  const successful = attempts.filter(
    (attempt) => attempt.status === "fulfilled",
  );
  assert.equal(successful.length, 1);
  const restored = await waitForState(
    host,
    (state) => state.players[0]?.connected === true,
  );
  assert.equal(restored.players.length, 1);
  const recovered = attempts.find((attempt) => attempt.status === "fulfilled");
  assert(recovered?.status === "fulfilled");
  await recovered.value.leave();
  await host.leave();
});

test("host reconnection preserves room code and blocks admission while dropped", {
  timeout: 10000,
}, async (t) => {
  const endpoint = await start(t, false, 2);
  const host = await new Client(endpoint).create<PublicPartyRoomState>("party");
  const initial = await nextState(host);
  const observerAdmission = await fetch(`${endpoint}/party/join`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ code: initial.code, nickname: "Observer" }),
  });
  const observer = await new Client(
    endpoint,
  ).consumeSeatReservation<PublicPartyRoomState>(
    await observerAdmission.json(),
  );
  await nextState(observer);
  const token = host.reconnectionToken;
  host.reconnection.enabled = false;
  const disconnectedState = waitForState(
    observer,
    (state) => !state.hostConnected,
  );
  await host.leave(false);
  const disconnected = await disconnectedState;
  const blocked = await fetch(`${endpoint}/party/join`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ code: initial.code, nickname: "Ada" }),
  });
  assert.equal(blocked.status, 503);
  assert.deepEqual(await blocked.json(), { error: "HOST_DISCONNECTED" });
  const recovered = await new Client(endpoint).reconnect<PublicPartyRoomState>(
    token,
  );
  const restored = await waitForState(
    recovered,
    (state) => state.hostConnected,
  );
  assert.equal(restored.code, disconnected.code);
  assert.equal(restored.hostConnected, true);
  const hostClosed = new Promise<void>((resolve) =>
    recovered.onLeave.once(() => resolve()),
  );
  const observerClosed = new Promise<void>((resolve) =>
    observer.onLeave.once(() => resolve()),
  );
  recovered.send("host:close");
  await Promise.all([hostClosed, observerClosed]);
});

test("expired player slots are released and expired host sessions close the room", {
  timeout: 10000,
}, async (t) => {
  const endpoint = await start(t, false, 0.1);
  const host = await new Client(endpoint).create<PublicPartyRoomState>("party");
  const initial = await nextState(host);
  const join = async () =>
    fetch(`${endpoint}/party/join`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ code: initial.code, nickname: "Ada" }),
    });
  const admission = await join();
  const player = await new Client(
    endpoint,
  ).consumeSeatReservation<PublicPartyRoomState>(await admission.json());
  player.reconnection.enabled = false;
  const releasedState = waitForPlayerCount(host, 0);
  await player.leave(false);
  await releasedState;
  const replacementAdmission = await join();
  assert.equal(replacementAdmission.status, 200);
  const replacement = await new Client(
    endpoint,
  ).consumeSeatReservation<PublicPartyRoomState>(
    await replacementAdmission.json(),
  );
  await nextState(replacement);
  const token = host.reconnectionToken;
  host.reconnection.enabled = false;
  const replacementClosed = new Promise<void>((resolve) =>
    replacement.onLeave.once(() => resolve()),
  );
  await host.leave(false);
  await replacementClosed;
  await new Promise((resolve) => setTimeout(resolve, 250));
  await assert.rejects(new Client(endpoint).reconnect(token));
  assert.equal((await join()).status, 404);
});

test("players join by code and receive synchronized public identities", {
  timeout: 10000,
}, async (t) => {
  const endpoint = await start(t);
  const host = new Client(endpoint);
  const hostRoom = await host.create<PublicPartyRoomState>("party");
  const hostState = await nextState(hostRoom);
  const hostUpdate = nextState(hostRoom);
  const admission = await fetch(`${endpoint}/party/join`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ code: hostState.code, nickname: "Ada" }),
  });
  assert.equal(admission.status, 200);
  const reservation = await admission.json();
  const player =
    await host.consumeSeatReservation<PublicPartyRoomState>(reservation);
  const playerState = await nextState(player);
  assert.equal(playerState.playerCount, 1);
  assert.deepEqual(
    playerState.players.map(({ nickname }) => nickname),
    ["Ada"],
  );
  assert.deepEqual(
    (await hostUpdate).players.map(({ id, nickname }) => ({ id, nickname })),
    playerState.players.map(({ id, nickname }) => ({ id, nickname })),
  );
  assert.equal("hostId" in playerState, false);
  const removedState = nextState(hostRoom);
  await player.leave();
  const removed = await removedState;
  assert.equal(removed.playerCount, 0);
  assert.deepEqual([...removed.players], []);
  await hostRoom.leave();
});

test("duplicate nicknames remain distinct and room player lists stay isolated", {
  timeout: 10000,
}, async (t) => {
  const endpoint = await start(t);
  const firstHost = await new Client(endpoint).create<PublicPartyRoomState>(
    "party",
  );
  const secondHost = await new Client(endpoint).create<PublicPartyRoomState>(
    "party",
  );
  const [firstState, secondState] = await Promise.all([
    nextState(firstHost),
    nextState(secondHost),
  ]);
  const firstUpdate = waitForPlayerCount(firstHost, 2);
  const secondUpdate = waitForPlayerCount(secondHost, 1);
  const makePlayer = async (code: string, nickname: string) => {
    const response = await fetch(`${endpoint}/party/join`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ code, nickname }),
    });
    assert.equal(response.status, 200);
    return new Client(endpoint).consumeSeatReservation<PublicPartyRoomState>(
      await response.json(),
    );
  };
  const [first, duplicate, isolated] = await Promise.all([
    makePlayer(firstState.code, "Same"),
    makePlayer(firstState.code, "Same"),
    makePlayer(secondState.code, "Other"),
  ]);
  const [firstPublic, secondPublic] = await Promise.all([
    firstUpdate,
    secondUpdate,
  ]);
  assert.deepEqual(
    firstPublic.players.map(({ nickname }) => nickname),
    ["Same", "Same"],
  );
  assert.notEqual(firstPublic.players[0].id, firstPublic.players[1].id);
  assert.deepEqual(
    secondPublic.players.map(({ nickname }) => nickname),
    ["Other"],
  );
  await Promise.all([first.leave(), duplicate.leave(), isolated.leave()]);
  await Promise.all([firstHost.leave(), secondHost.leave()]);
});

test("admission validates codes and nicknames and enforces sixteen player slots", {
  timeout: 15000,
}, async (t) => {
  const endpoint = await start(t);
  const host = await new Client(endpoint).create<PublicPartyRoomState>("party");
  const state = await nextState(host);
  const join = async (code: string, nickname: string) => {
    const response = await fetch(`${endpoint}/party/join`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ code, nickname }),
    });
    return response;
  };
  assert.equal((await join("bad", "Ada")).status, 400);
  assert.equal((await join("ZZZZZZ", "Ada")).status, 404);
  assert.equal((await join(state.code, " ")).status, 400);
  const players = await Promise.all(
    Array.from({ length: 16 }, (_, index) =>
      join(state.code, `Player ${index}`),
    ),
  );
  assert.equal(players.filter(({ status }) => status === 200).length, 16);
  const reservations = await Promise.all(
    players.map((response) => response.json()),
  );
  const clients = await Promise.all(
    reservations.map((reservation) =>
      new Client(endpoint).consumeSeatReservation<PublicPartyRoomState>(
        reservation,
      ),
    ),
  );
  const full = await join(state.code, "Seventeenth");
  assert.equal(full.status, 409, await full.text());
  for (const client of clients) await client.leave();
  const availableAgain = await join(state.code, "Replacement");
  assert.equal(availableAgain.status, 200);
  const replacement = await new Client(
    endpoint,
  ).consumeSeatReservation<PublicPartyRoomState>(await availableAgain.json());
  await replacement.leave();
  host.send("host:close");
  await new Promise<void>((resolve) => host.onLeave.once(() => resolve()));
  await host.leave();
});

test("sixteen real clients converge on one full room under concurrent admission", {
  timeout: 20000,
}, async (t) => {
  const endpoint = await start(t);
  const host = trackRoom(
    t,
    await new Client(endpoint).create<PublicPartyRoomState>("party"),
  );
  const initial = await nextState(host);
  const responses = await Promise.all(
    Array.from({ length: 20 }, (_, index) =>
      fetch(`${endpoint}/party/join`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          code: initial.code,
          nickname: `Concurrent ${index}`,
        }),
      }),
    ),
  );
  const accepted = responses.filter((response) => response.status === 200);
  const rejected = responses.filter((response) => response.status !== 200);
  assert.equal(accepted.length, 16);
  assert.equal(rejected.length, 4);
  assert.ok(rejected.every((response) => response.status === 409));

  const players = await Promise.all(
    accepted.map(async (response) =>
      trackRoom(
        t,
        await new Client(endpoint).consumeSeatReservation<PublicPartyRoomState>(
          await response.json(),
        ),
      ),
    ),
  );
  const hostFull = await waitForPlayerCount(host, 16);
  assert.equal(hostFull.players.length, 16);
  assert.equal(new Set(hostFull.players.map(({ id }) => id)).size, 16);

  const clientStates = await Promise.all(
    players.map((player) =>
      player.state.playerCount === 16
        ? Promise.resolve(player.state)
        : waitForPlayerCount(player, 16),
    ),
  );
  for (const state of clientStates) {
    assert.equal(state.playerCount, 16);
    assert.deepEqual(
      [...state.players].map(({ id }) => id).sort(),
      [...hostFull.players].map(({ id }) => id).sort(),
    );
  }

  const extra = await fetch(`${endpoint}/party/join`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ code: initial.code, nickname: "Overflow" }),
  });
  assert.equal(extra.status, 409);
  assert.equal((await extra.json()).error, "ROOM_FULL");
  await Promise.all(players.map((player) => player.leave()));
  assert.equal((await waitForPlayerCount(host, 0)).playerCount, 0);

  const replacement = await fetch(`${endpoint}/party/join`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ code: initial.code, nickname: "Replacement" }),
  });
  assert.equal(replacement.status, 200);
  trackRoom(
    t,
    await new Client(endpoint).consumeSeatReservation<PublicPartyRoomState>(
      await replacement.json(),
    ),
  );
});

test("expired recovery tokens fail and repeated room cleanup preserves isolation", {
  timeout: 15000,
}, async (t) => {
  const endpoint = await start(t, false, 0.1);
  const makeHost = async () =>
    trackRoom(
      t,
      await new Client(endpoint).create<PublicPartyRoomState>("party"),
    );
  const makePlayer = async (code: string, nickname: string) => {
    const response = await fetch(`${endpoint}/party/join`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ code, nickname }),
    });
    assert.equal(response.status, 200);
    return trackRoom(
      t,
      await new Client(endpoint).consumeSeatReservation<PublicPartyRoomState>(
        await response.json(),
      ),
    );
  };

  const survivingHost = await makeHost();
  const closingHost = await makeHost();
  const [survivingState, closingState] = await Promise.all([
    nextState(survivingHost),
    nextState(closingHost),
  ]);
  const survivor = await makePlayer(survivingState.code, "Survivor");
  const expiring = await makePlayer(closingState.code, "Expiring");
  const closureTarget = await makePlayer(closingState.code, "Closure target");
  await Promise.all([
    nextState(survivor),
    nextState(expiring),
    nextState(closureTarget),
  ]);
  const recoveryToken = expiring.reconnectionToken;
  expiring.reconnection.enabled = false;
  const expiredAtHost = waitForPlayerCount(closingHost, 0);
  await expiring.leave(false);
  await expiredAtHost;
  await new Promise((resolve) => setTimeout(resolve, 150));
  await assert.rejects(
    new Client(endpoint).reconnect<PublicPartyRoomState>(recoveryToken),
  );

  const survivorUnchanged = await waitForPlayerCount(survivingHost, 1);
  assert.deepEqual(
    [...survivorUnchanged.players].map(({ nickname }) => nickname),
    ["Survivor"],
  );
  const closureTargetClosed = new Promise<void>((resolve) =>
    closureTarget.onLeave.once(() => resolve()),
  );
  closingHost.send("host:close");
  await closureTargetClosed;
  await assert.equal(
    (
      await fetch(`${endpoint}/party/join`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ code: closingState.code, nickname: "Nope" }),
      })
    ).status,
    404,
  );
  assert.equal((await waitForPlayerCount(survivingHost, 1)).playerCount, 1);
  for (let index = 0; index < 4; index += 1) {
    const host = await makeHost();
    const state = await nextState(host);
    const hostClosed = new Promise<void>((resolve) =>
      host.onLeave.once(() => resolve()),
    );
    host.send("host:close");
    await hostClosed;
    const response = await fetch(`${endpoint}/party/join`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ code: state.code, nickname: "Nope" }),
    });
    assert.equal(response.status, 404);
  }
});

test("authorized player avatar updates synchronize and host or other sessions cannot update", {
  timeout: 10000,
}, async (t) => {
  const endpoint = await start(t);
  const host = trackRoom(
    t,
    await new Client(endpoint).create<PublicPartyRoomState>("party"),
  );
  const initial = await nextState(host);
  const response = await fetch(`${endpoint}/party/join`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ code: initial.code, nickname: "Luna" }),
  });
  const player = trackRoom(
    t,
    await new Client(endpoint).consumeSeatReservation<PublicPartyRoomState>(
      await response.json(),
    ),
  );
  const secondResponse = await fetch(`${endpoint}/party/join`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ code: initial.code, nickname: "Luna" }),
  });
  trackRoom(
    t,
    await new Client(endpoint).consumeSeatReservation<PublicPartyRoomState>(
      await secondResponse.json(),
    ),
  );
  const admitted = await waitForPlayerCount(host, 2);
  assert.deepEqual(avatarOf(admitted.players[0]), {
    color: "purple",
    body: "round",
    eyes: "normal",
    mouth: "smile",
  });
  player.send("player:avatar:update", {
    color: "teal",
    body: "bean",
    eyes: "wide",
    mouth: "happy",
  });
  const changed = await waitForState(
    host,
    (state) => state.players[0]?.avatar.color === "teal",
  );
  assert.deepEqual(avatarOf(changed.players[0]), {
    color: "teal",
    body: "bean",
    eyes: "wide",
    mouth: "happy",
  });
  assert.deepEqual(avatarOf(changed.players[1]), {
    color: "purple",
    body: "round",
    eyes: "normal",
    mouth: "smile",
  });
  assert.deepEqual(
    avatarOf(player.state.players[0]),
    avatarOf(changed.players[0]),
  );
  player.send("player:avatar:update", {
    color: "#fff",
    body: "round",
    eyes: "normal",
    mouth: "smile",
  });
  await new Promise((resolve) => setTimeout(resolve, 30));
  assert.deepEqual(
    avatarOf(host.state.players[0]),
    avatarOf(changed.players[0]),
  );
  host.send("player:avatar:update", {
    color: "coral",
    body: "round",
    eyes: "normal",
    mouth: "smile",
  });
  await new Promise((resolve) => setTimeout(resolve, 30));
  assert.deepEqual(
    avatarOf(host.state.players[0]),
    avatarOf(changed.players[0]),
  );
});
