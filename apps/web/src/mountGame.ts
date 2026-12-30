import type Phaser from "phaser";

export function mountGame(create: () => Pick<Phaser.Game, "destroy">) {
  let disposed = false;
  let game: Pick<Phaser.Game, "destroy"> | undefined;

  // StrictMode cleans up its first effect before this microtask runs.
  queueMicrotask(() => {
    if (!disposed) game = create();
  });

  return () => {
    disposed = true;
    game?.destroy(true);
  };
}
