import { Link, Route, Routes } from "react-router";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { createHostRoom, type HostRoomStatus } from "./host-room";
import { Button, ConnectionStatus } from "./ui";
import "./styles.css";

const SmokeTest = import.meta.env.DEV
  ? lazy(() => import("./SmokeTest"))
  : null;
const PhaserDemo = import.meta.env.DEV
  ? lazy(() => import("./PhaserDemo"))
  : null;
const DesignPreview = import.meta.env.DEV
  ? lazy(() => import("./DesignPreview"))
  : null;

export function MainMenu() {
  return (
    <main className="menu-screen">
      <header className="menu-header">
        <Link className="brand-mark" to="/" aria-label="Party Platform, inicio">
          <span className="brand-icon" aria-hidden="true">
            P
          </span>
          <span>
            Party <em>Platform</em>
          </span>
        </Link>
        <span className="menu-kicker">JUNTOS SE JUEGA MEJOR</span>
      </header>

      <section className="menu-hero" aria-labelledby="menu-title">
        <div className="hero-copy">
          <p className="eyebrow">
            <span aria-hidden="true" /> LA FIESTA EMPIEZA AQUÍ
          </p>
          <h1 id="menu-title">
            Una pantalla.
            <br />
            Toda la <span>fiesta.</span>
          </h1>
          <p className="hero-subtitle">
            Reúne a tu gente y prepárate para jugar.
          </p>
          <nav className="menu-actions" aria-label="Elige cómo jugar">
            <Link
              className="party-button menu-action menu-action-host"
              to="/host"
            >
              <span className="action-icon" aria-hidden="true">
                ▣
              </span>
              <span className="action-copy">
                <strong>Crear partida</strong>
                <small>En la pantalla grande</small>
              </span>
              <span className="action-arrow" aria-hidden="true">
                ↗
              </span>
            </Link>
            <Link
              className="party-button menu-action menu-action-join"
              to="/join"
            >
              <span className="action-icon" aria-hidden="true">
                ✦
              </span>
              <span className="action-copy">
                <strong>Unirse a partida</strong>
                <small>Desde tu teléfono</small>
              </span>
              <span className="action-arrow" aria-hidden="true">
                ↗
              </span>
            </Link>
          </nav>
        </div>

        <div className="party-art" aria-hidden="true">
          <span className="art-spark spark-one">✳</span>
          <span className="art-spark spark-two">✦</span>
          <span className="art-spark spark-three">✳</span>
          <span className="art-ring" />
          <span className="art-orbit orbit-one" />
          <span className="art-orbit orbit-two" />
          <span className="art-creature creature-purple">
            <i />
            <b />
          </span>
          <span className="art-creature creature-teal">
            <i />
            <b />
          </span>
          <span className="art-creature creature-coral">
            <i />
            <b />
          </span>
          <span className="art-pedestal" />
          <span className="art-caption">TU GRUPO · TUS REGLAS · TU FIESTA</span>
        </div>
      </section>
      <footer className="menu-footer">
        <span>HECHO PARA JUGAR EN GRUPO</span>
        <span className="footer-dot" /> <span>2–16 JUGADORES</span>
      </footer>
    </main>
  );
}

function EntryPage({ type }: { type: "host" | "join" }) {
  const isHost = type === "host";
  if (isHost) return <HostPage />;
  const title = isHost
    ? "La pantalla grande te espera."
    : "Tu teléfono, tu control.";
  return (
    <main className={`entry-screen entry-${type}`}>
      <header className="menu-header">
        <Link className="brand-mark" to="/" aria-label="Party Platform, inicio">
          <span className="brand-icon" aria-hidden="true">
            P
          </span>
          <span>
            Party <em>Platform</em>
          </span>
        </Link>
        <Link className="back-link" to="/">
          ← <span>Volver al inicio</span>
        </Link>
      </header>
      <section className="entry-content" aria-labelledby="entry-title">
        <span className="entry-symbol" aria-hidden="true">
          {isHost ? "▣" : "✦"}
        </span>
        <p className="eyebrow">
          {isHost ? "MODO PANTALLA COMPARTIDA" : "MODO CONTROL MÓVIL"}
        </p>
        <h1 id="entry-title">{title}</h1>
        <p className="entry-status">
          <span className="status-icon" aria-hidden="true">
            ✦
          </span>{" "}
          Esta experiencia estará disponible pronto.
        </p>
      </section>
    </main>
  );
}

function HostPage() {
  const [status, setStatus] = useState<HostRoomStatus | undefined>();
  const [creating, setCreating] = useState(false);
  const [closing, setClosing] = useState(false);
  const creatingRef = useRef(false);
  const sessionRef = useRef<ReturnType<typeof createHostRoom> | undefined>(
    undefined,
  );
  const mountedRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      sessionRef.current?.dispose();
      sessionRef.current = undefined;
    };
  }, []);

  const createRoom = () => {
    if (creatingRef.current || sessionRef.current) return;
    creatingRef.current = true;
    setCreating(true);
    setClosing(false);
    setStatus(undefined);
    const session = createHostRoom(
      import.meta.env.VITE_SERVER_URL ?? "http://127.0.0.1:3000",
      (next) => {
        if (!mountedRef.current) return;
        setStatus(next);
        if (next.kind === "error") {
          sessionRef.current = undefined;
          setClosing(false);
        }
        if (next.kind === "closed") {
          sessionRef.current = undefined;
          setClosing(false);
        }
      },
    );
    sessionRef.current = session;
    void session.ready
      .catch(() => undefined)
      .finally(() => {
        creatingRef.current = false;
        if (mountedRef.current) setCreating(false);
      });
  };

  const closeRoom = () => {
    if (!sessionRef.current || closing) return;
    setClosing(true);
    sessionRef.current.close();
  };

  const room = status?.kind === "connected" ? status.room : undefined;
  const message =
    status?.kind === "error"
      ? status.message
      : status?.kind === "disconnected"
        ? "Se perdió la conexión con la sala. La sala podría seguir activa durante la recuperación del servidor."
        : status?.kind === "closed"
          ? "La sala se cerró correctamente."
          : undefined;

  return (
    <main className="entry-screen entry-host">
      <header className="menu-header">
        <Link className="brand-mark" to="/" aria-label="Party Platform, inicio">
          <span className="brand-icon" aria-hidden="true">
            P
          </span>
          <span>
            Party <em>Platform</em>
          </span>
        </Link>
        <Link className="back-link" to="/">
          ← <span>Volver al inicio</span>
        </Link>
      </header>
      <section
        className="entry-content host-content"
        aria-labelledby="entry-title"
      >
        <span className="entry-symbol" aria-hidden="true">
          ▣
        </span>
        <p className="eyebrow">MODO PANTALLA COMPARTIDA</p>
        <h1 id="entry-title">La pantalla grande te espera.</h1>
        {creating ? (
          <p className="entry-status" role="status">
            Conectando con el servidor y creando tu sala…
          </p>
        ) : room ? (
          <div className="host-room" aria-live="polite">
            <ConnectionStatus
              state={room.hostConnected ? "connected" : "disconnected"}
              label="Sala"
            />
            <p className="host-code-label">CÓDIGO PARA UNIRSE</p>
            <p className="host-room-code">{room.code}</p>
            <p className="host-player-count">
              {room.playerCount} / {room.maxPlayers} jugadores
            </p>
            <Button
              type="button"
              className="host-close-button"
              disabled={closing}
              onClick={closeRoom}
            >
              {closing ? "Cerrando sala…" : "Cerrar sala"}
            </Button>
          </div>
        ) : (
          <>
            <p className="entry-status" role={message ? "status" : undefined}>
              <span className="status-icon" aria-hidden="true">
                ✦
              </span>{" "}
              {message ??
                "Crea una sala y comparte su código para que tus amigos se unan."}
            </p>
            {status?.kind !== "disconnected" && (
              <Button
                type="button"
                className="host-create-button"
                disabled={creating}
                onClick={createRoom}
              >
                {creating
                  ? "Creando sala…"
                  : status?.kind === "error"
                    ? "Intentar de nuevo"
                    : "Crear sala"}
              </Button>
            )}
          </>
        )}
      </section>
    </main>
  );
}

function NotFound() {
  return (
    <main className="entry-screen not-found-screen">
      <header className="menu-header">
        <Link className="brand-mark" to="/" aria-label="Party Platform, inicio">
          <span className="brand-icon" aria-hidden="true">
            P
          </span>
          <span>
            Party <em>Platform</em>
          </span>
        </Link>
      </header>
      <section className="entry-content" aria-labelledby="entry-title">
        <span className="entry-symbol not-found-symbol" aria-hidden="true">
          ?
        </span>
        <p className="eyebrow">RUTA NO ENCONTRADA</p>
        <h1 id="entry-title">Parece que esta fiesta no existe.</h1>
        <Link className="party-button menu-action not-found-action" to="/">
          Volver al inicio <span aria-hidden="true">↗</span>
        </Link>
      </section>
    </main>
  );
}

function DevelopmentTools() {
  return (
    <main className="app-shell">
      <h1 className="app-title">Herramientas de desarrollo</h1>
      {DesignPreview && (
        <Suspense fallback={<p>Abriendo el preview…</p>}>
          <DesignPreview />
        </Suspense>
      )}
      {SmokeTest && (
        <Suspense fallback={<p>Loading multiplayer test…</p>}>
          <SmokeTest />
        </Suspense>
      )}
      {PhaserDemo && (
        <Suspense fallback={<p>Loading Phaser…</p>}>
          <PhaserDemo />
        </Suspense>
      )}
    </main>
  );
}

export function App() {
  return (
    <Routes>
      <Route path="/" element={<MainMenu />} />
      <Route path="/host" element={<EntryPage type="host" />} />
      <Route path="/join" element={<EntryPage type="join" />} />
      {import.meta.env.DEV && (
        <Route path="/__dev" element={<DevelopmentTools />} />
      )}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
