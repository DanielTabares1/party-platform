import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import type { PublicPartyRoomState } from "@party/contracts";
import { Button, ConnectionStatus } from "./ui";
import { createJoinUrl } from "./lobby";

export function Lobby({
  room,
  onClose,
  closing,
  configuredOrigin,
  currentOrigin,
}: {
  room: PublicPartyRoomState;
  onClose: () => void;
  closing: boolean;
  configuredOrigin?: string;
  currentOrigin: string;
}) {
  const joinUrl = createJoinUrl(room.code, currentOrigin, configuredOrigin);
  const qrUrl = joinUrl.ok ? joinUrl.url : undefined;
  const [qrImage, setQrImage] = useState<string>();
  const [qrFailed, setQrFailed] = useState(false);
  const previousPlayers = useRef(
    room.players.map((player) => ({
      id: player.id,
      nickname: player.nickname,
    })),
  );
  const [leaving, setLeaving] = useState<
    Array<{ id: string; nickname: string; slot: number }>
  >([]);

  useEffect(() => {
    let active = true;
    setQrImage(undefined);
    setQrFailed(false);
    if (qrUrl) {
      void QRCode.toDataURL(qrUrl, {
        errorCorrectionLevel: "M",
        margin: 2,
        width: 220,
        color: { dark: "#17152b", light: "#ffffff" },
      })
        .then((image) => {
          if (active) setQrImage(image);
        })
        .catch(() => {
          if (active) setQrFailed(true);
        });
    }
    return () => {
      active = false;
    };
  }, [qrUrl]);

  const playerMembership = JSON.stringify(
    room.players.map((player) => ({
      id: player.id,
      nickname: player.nickname,
    })),
  );
  useEffect(() => {
    const currentPlayers = JSON.parse(playerMembership) as Array<{
      id: string;
      nickname: string;
    }>;
    const currentIds = new Set(currentPlayers.map((player) => player.id));
    const removed = previousPlayers.current.flatMap((player, slot) =>
      currentIds.has(player.id)
        ? []
        : [{ id: player.id, nickname: player.nickname, slot }],
    );
    previousPlayers.current = currentPlayers;
    if (removed.length === 0) return;
    setLeaving(removed);
    const timeout = window.setTimeout(() => setLeaving([]), 220);
    return () => window.clearTimeout(timeout);
  }, [playerMembership]);

  return (
    <main className="lobby-screen" aria-labelledby="lobby-title">
      <header className="lobby-header">
        <div>
          <p className="eyebrow">
            <span aria-hidden="true" /> SALA LISTA
          </p>
          <h1 id="lobby-title">¡Que se una la fiesta!</h1>
        </div>
        <ConnectionStatus
          state={room.hostConnected ? "connected" : "disconnected"}
          label="Pantalla"
        />
      </header>

      <section className="lobby-main">
        <div className="lobby-invite">
          <p className="lobby-section-label">CÓDIGO PARA UNIRSE</p>
          <p className="lobby-room-code">{room.code}</p>
          <p className="lobby-count" aria-live="polite">
            {room.playerCount} de {room.maxPlayers} jugadores
          </p>
          <div className="lobby-qr-wrap">
            {qrImage ? (
              <img
                className="lobby-qr"
                src={qrImage}
                alt={`Código QR para unirse a la sala ${room.code}`}
              />
            ) : qrFailed ? (
              <div className="lobby-qr-error" role="alert">
                No se pudo generar el QR
              </div>
            ) : joinUrl.ok ? (
              <div className="lobby-qr-loading" role="status">
                Preparando QR…
              </div>
            ) : (
              <div className="lobby-qr-error" role="alert">
                QR no disponible
              </div>
            )}
          </div>
          <p className="lobby-join-url">
            {joinUrl.ok ? joinUrl.url : joinUrl.error}
          </p>
          {joinUrl.ok && joinUrl.isLoopback && (
            <p className="lobby-network-note" role="status">
              Esta dirección local puede no abrirse desde otros dispositivos.
              Configura VITE_PUBLIC_WEB_URL para compartir el QR.
            </p>
          )}
          {!joinUrl.ok && (
            <p className="lobby-network-note" role="alert">
              {joinUrl.error}
            </p>
          )}
        </div>

        <section className="lobby-players" aria-label="Jugadores de la sala">
          <div className="lobby-players-heading">
            <h2>Jugadores</h2>
            <span className="lobby-player-total">
              {room.playerCount}/{room.maxPlayers}
            </span>
          </div>
          <div className="player-grid">
            {Array.from({ length: 16 }, (_, index) => {
              const player = room.players[index];
              const departing = !player
                ? leaving.find((item) => item.slot === index)
                : undefined;
              return (
                <div
                  role="img"
                  className={`player-slot${player ? " is-occupied" : ""}${departing ? " is-leaving" : ""}${player && !player.connected ? " is-disconnected" : ""}`}
                  key={player?.id ?? departing?.id ?? `available-${index + 1}`}
                  aria-label={
                    player
                      ? `${player.nickname}, ${player.connected ? "conectado" : "desconectado"}`
                      : departing
                        ? `${departing.nickname}, saliendo de la sala`
                        : `Lugar ${index + 1}, disponible`
                  }
                >
                  <span className="player-slot-number">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="player-avatar" aria-hidden="true">
                    {player
                      ? player.nickname.trim().charAt(0).toLocaleUpperCase() ||
                        "?"
                      : "＋"}
                  </span>
                  <span className="player-name">
                    {player?.nickname ?? departing?.nickname ?? "Disponible"}
                  </span>
                  <span className="player-state">
                    {player
                      ? player.connected
                        ? "● Conectado"
                        : "◌ Desconectado"
                      : departing
                        ? "Saliendo"
                        : "Esperando"}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </section>
      <footer className="lobby-footer">
        <span>Escanea el QR o escribe el código en tu teléfono</span>
        <Button
          type="button"
          className="host-close-button"
          disabled={closing}
          onClick={onClose}
        >
          {closing ? "Cerrando sala…" : "Cerrar sala"}
        </Button>
      </footer>
    </main>
  );
}
