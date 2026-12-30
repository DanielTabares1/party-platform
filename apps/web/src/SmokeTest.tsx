import { useEffect, useState } from "react";
import { connectSmoke, type SmokeStatus } from "./smoke";

export default function SmokeTest() {
  const [status, setStatus] = useState<SmokeStatus>("Connecting…");
  useEffect(
    () =>
      connectSmoke(
        import.meta.env.VITE_SERVER_URL ?? "http://127.0.0.1:3000",
        setStatus,
      ),
    [],
  );
  return (
    <section>
      <h2>Multiplayer smoke test</h2>
      {typeof status === "string" ? (
        <p role="status">{status}</p>
      ) : (
        <button type="button" onClick={status.increment}>
          Increment shared count ({status.count})
        </button>
      )}
    </section>
  );
}
