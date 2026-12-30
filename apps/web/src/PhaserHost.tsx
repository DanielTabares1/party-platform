import Phaser from "phaser";
import { useEffect, useRef } from "react";
import { mountGame } from "./mountGame";

export function PhaserHost({ scene }: { scene: typeof Phaser.Scene }) {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const parent = container.current;
    if (!parent) return;
    return mountGame(
      () =>
        new Phaser.Game({
          parent,
          type: Phaser.AUTO,
          scene,
          audio: { noAudio: true },
          scale: {
            mode: Phaser.Scale.FIT,
            autoCenter: Phaser.Scale.CENTER_BOTH,
            width: 1280,
            height: 720,
          },
        }),
    );
  }, [scene]);

  return (
    <div
      ref={container}
      style={{ width: "min(100%, 160vh)", aspectRatio: "16 / 9" }}
    />
  );
}
