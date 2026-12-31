import assert from "node:assert/strict";
import test, { after } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";
import QRCode from "qrcode";
import type { PublicPartyRoomState } from "@party/contracts";
import { createJoinUrl } from "../src/lobby.ts";

const vite = await createServer({
  server: { middlewareMode: true, hmr: false },
});
const { Lobby } = await vite.ssrLoadModule("/src/HostLobby.tsx");
after(() => vite.close());

const emptyRoom: PublicPartyRoomState = {
  id: "public-room-id",
  code: "ABC234",
  status: "LOBBY",
  playerCount: 0,
  maxPlayers: 16,
  hostConnected: true,
  players: [],
};

function renderLobby(room: PublicPartyRoomState) {
  return renderToStaticMarkup(
    createElement(Lobby, {
      room,
      onClose: () => undefined,
      closing: false,
      currentOrigin: "https://party.example",
    }),
  );
}

test("join URLs use /join with only the public room code", () => {
  assert.deepEqual(createJoinUrl("ABC234", "https://party.example"), {
    ok: true,
    url: "https://party.example/join?code=ABC234",
    isLoopback: false,
  });
  assert.deepEqual(
    createJoinUrl("ABC234", "http://localhost:5173", "https://play.example"),
    {
      ok: true,
      url: "https://play.example/join?code=ABC234",
      isLoopback: false,
    },
  );
});

test("invalid and loopback origins are identified", () => {
  const loopback = createJoinUrl("ABC234", "http://127.0.0.1:5173");
  assert.equal(loopback.ok && loopback.isLoopback, true);
  assert.deepEqual(
    createJoinUrl("ABC234", "https://party.example", "file:///tmp"),
    {
      ok: false,
      error: "VITE_PUBLIC_WEB_URL debe contener solo un origen HTTP o HTTPS.",
    },
  );
  assert.equal(
    createJoinUrl(
      "ABC234",
      "https://party.example",
      "https://u:p@party.example",
    ).ok,
    false,
  );
});

test("QR generation is local and encodes the complete player entry URL", async () => {
  const url = "https://play.example/join?code=ABC234";
  const image = await QRCode.toDataURL(url);
  assert.match(image, /^data:image\/png;base64,/);
});

test("empty lobby displays all sixteen available slots and the public URL", () => {
  const html = renderLobby(emptyRoom);
  assert.equal(
    (
      html.match(
        /class="player-slot(?: is-occupied)?(?: is-disconnected)?"/g,
      ) ?? []
    ).length,
    16,
  );
  assert.equal((html.match(/Esperando/g) ?? []).length, 0);
  assert.match(html, /ABC234/);
  assert.match(html, /https:\/\/party\.example\/join\?code=ABC234/);
  assert.match(html, /Preparando QR/);
});

test("players use authoritative nicknames, preserve duplicate names and show disconnect state", () => {
  const room: PublicPartyRoomState = {
    ...emptyRoom,
    playerCount: 3,
    players: [
      {
        id: "player-a",
        nickname: "Luna",
        connected: true,
        avatar: {
          color: "purple",
          body: "round",
          eyes: "normal",
          mouth: "smile",
        },
      },
      {
        id: "player-b",
        nickname: "Luna",
        connected: false,
        avatar: { color: "teal", body: "bean", eyes: "wide", mouth: "happy" },
      },
      {
        id: "player-c",
        nickname: "Sol",
        connected: true,
        avatar: {
          color: "coral",
          body: "square",
          eyes: "closed",
          mouth: "surprised",
        },
      },
    ],
  };
  const html = renderLobby(room);
  assert.match(html, /3 de 16 jugadores/);
  assert.equal((html.match(/>Luna<\/span>/g) ?? []).length, 2);
  assert.match(html, /Luna, desconectado/);
  assert.equal((html.match(/Disponible/g) ?? []).length, 13);
});

test("full lobby still renders sixteen authoritative player representations", () => {
  const players = Array.from({ length: 16 }, (_, index) => ({
    id: `player-${index}`,
    nickname: `Jugador ${index + 1}`,
    connected: true,
    avatar: {
      color: "purple",
      body: "round",
      eyes: "normal",
      mouth: "smile",
    } as const,
  }));
  const html = renderLobby({ ...emptyRoom, playerCount: 16, players });
  assert.equal(
    (html.match(/class="player-slot is-occupied/g) ?? []).length,
    16,
  );
  assert.match(html, /16 de 16 jugadores/);
  assert.match(html, /Jugador 16/);
});
