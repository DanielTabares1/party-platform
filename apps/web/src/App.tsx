import { lazy, Suspense } from "react";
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

export function App() {
  return (
    <main className="app-shell">
      <h1 className="app-title">
        Party <span>Platform</span>
      </h1>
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
