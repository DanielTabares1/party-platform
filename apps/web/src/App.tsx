import {
  Link,
  Route,
  Routes,
  useNavigate,
  useSearchParams,
} from "react-router";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { createHostRoom, type HostRoomStatus } from "./host-room";
import { Lobby } from "./HostLobby";
import { Button, ConnectionStatus, Panel, TextInput } from "./ui";
import { Avatar, AvatarEditor } from "./Avatar";
import type { AvatarConfig } from "@party/contracts";
import {
  createPlayerRoom,
  normalizeJoinInput,
  type PlayerRoomStatus,
} from "./player-room";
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
  if (room) {
    return (
      <Lobby
        room={room}
        onClose={closeRoom}
        closing={closing}
        configuredOrigin={import.meta.env.VITE_PUBLIC_WEB_URL}
        currentOrigin={
          typeof window === "undefined"
            ? "http://localhost"
            : window.location.origin
        }
      />
    );
  }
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

function JoinPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [code, setCode] = useState(() =>
    (searchParams.get("code") ?? "").toUpperCase(),
  );
  const [nickname, setNickname] = useState("");
  const [status, setStatus] = useState<PlayerRoomStatus | undefined>();
  const [connecting, setConnecting] = useState(false);
  const [errors, setErrors] = useState<{ code?: string; nickname?: string }>(
    {},
  );
  const [customizing, setCustomizing] = useState(false);
  const [avatarError, setAvatarError] = useState<string>();
  const activeRef = useRef(false);
  const sessionRef = useRef<ReturnType<typeof createPlayerRoom> | undefined>(
    undefined,
  );
  const mountedRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      activeRef.current = false;
      sessionRef.current?.dispose();
      sessionRef.current = undefined;
    };
  }, []);

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (activeRef.current || sessionRef.current) return;
    const normalized = normalizeJoinInput(code, nickname);
    setCode(normalized.code);
    setNickname(normalized.nickname);
    const nextErrors = {
      code: normalized.codeError,
      nickname: normalized.nicknameError,
    };
    setErrors(nextErrors);
    if (nextErrors.code || nextErrors.nickname) return;
    activeRef.current = true;
    setConnecting(true);
    setStatus(undefined);
    const session = createPlayerRoom(
      import.meta.env.VITE_SERVER_URL ?? "http://127.0.0.1:3000",
      normalized.code,
      normalized.nickname,
      (next) => {
        if (!mountedRef.current) return;
        setStatus(next);
        if (
          next.kind === "error" ||
          next.kind === "disconnected" ||
          next.kind === "closed"
        ) {
          session.dispose();
          activeRef.current = false;
          sessionRef.current = undefined;
          setConnecting(false);
        }
      },
    );
    sessionRef.current = session;
    void session.ready
      .catch(() => undefined)
      .finally(() => {
        if (mountedRef.current) setConnecting(false);
      });
  };

  const leave = () => {
    sessionRef.current?.leave();
    sessionRef.current = undefined;
    activeRef.current = false;
    navigate("/");
  };

  const connected = status?.kind === "connected" ? status : undefined;
  const terminal = status?.kind === "closed" || status?.kind === "disconnected";
  return (
    <main className="entry-screen entry-join">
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
      <section className="join-content" aria-labelledby="entry-title">
        <span className="entry-symbol" aria-hidden="true">
          ✦
        </span>
        <p className="eyebrow">MODO CONTROL MÓVIL</p>
        {connected ? (
          <Panel className="join-panel join-waiting">
            <Avatar
              config={connected.player.avatar}
              label="Tu personaje confirmado"
              className="waiting-avatar"
            />
            <h1 id="entry-title">¡Ya estás en la fiesta!</h1>
            <p className="join-player-name">{connected.player.nickname}</p>
            <ConnectionStatus state="connected" label="Sala" />
            <p className="entry-status" role="status">
              Esperando a que empiece el juego…
            </p>
            <button
              type="button"
              className="avatar-customize-toggle"
              aria-expanded={customizing}
              onClick={() => setCustomizing((open) => !open)}
            >
              {customizing
                ? "Ocultar personalización"
                : "Personalizar personaje"}
            </button>
            {customizing && (
              <AvatarEditor
                initial={connected.player.avatar}
                error={connected.avatarError ?? avatarError}
                onApply={(avatar: AvatarConfig) => {
                  setAvatarError(undefined);
                  sessionRef.current?.updateAvatar(avatar);
                }}
              />
            )}
            <Button type="button" className="join-submit" onClick={leave}>
              Salir de la sala
            </Button>
          </Panel>
        ) : terminal ? (
          <Panel className="join-panel">
            <h1 id="entry-title">
              {status.kind === "closed"
                ? "La sala se cerró."
                : "Se perdió la conexión."}
            </h1>
            <p className="entry-status" role="status">
              {status.kind === "closed"
                ? "El anfitrión cerró la sala."
                : "Tu conexión con la sala se interrumpió. No intentaremos crear otra sesión automáticamente."}
            </p>
            <Button
              type="button"
              className="join-submit"
              onClick={() => navigate("/")}
            >
              Volver al menú
            </Button>
          </Panel>
        ) : (
          <Panel className="join-panel">
            <h1 id="entry-title">Únete a la partida.</h1>
            <p className="join-intro">
              Escribe el código de la pantalla grande y elige tu apodo.
            </p>
            <form className="join-form" onSubmit={submit} noValidate>
              <TextInput
                label="Código de sala"
                value={code}
                onChange={(event) => setCode(event.target.value.toUpperCase())}
                error={errors.code}
                autoComplete="off"
                autoCapitalize="characters"
                enterKeyHint="next"
                maxLength={6}
                disabled={connecting}
              />
              <TextInput
                label="Tu apodo"
                value={nickname}
                onChange={(event) => setNickname(event.target.value)}
                error={errors.nickname}
                autoComplete="nickname"
                enterKeyHint="go"
                maxLength={20}
                disabled={connecting}
              />
              {connecting ? (
                <p className="entry-status" role="status">
                  <ConnectionStatus state="connecting" label="Sala" />{" "}
                  Conectando con la sala…
                </p>
              ) : status?.kind === "error" ? (
                <p className="join-error" role="alert">
                  {status.message}
                </p>
              ) : null}
              <Button
                type="submit"
                className="join-submit"
                disabled={connecting}
              >
                {connecting ? "Conectando…" : "¡Unirme!"}
              </Button>
            </form>
          </Panel>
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
      <Route path="/join" element={<JoinPage />} />
      {import.meta.env.DEV && (
        <Route path="/__dev" element={<DevelopmentTools />} />
      )}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
