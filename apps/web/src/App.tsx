import { lazy, Suspense } from "react";

const SmokeTest = import.meta.env.DEV
  ? lazy(() => import("./SmokeTest"))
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
    </main>
  );
}
