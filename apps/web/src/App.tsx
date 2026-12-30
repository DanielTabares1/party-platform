import { lazy, Suspense } from "react";

const SmokeTest = import.meta.env.DEV
  ? lazy(() => import("./SmokeTest"))
  : null;

const PhaserDemo = import.meta.env.DEV
  ? lazy(() => import("./PhaserDemo"))
  : null;

export function App() {
  return (
    <main>
      <h1>Party Platform</h1>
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
