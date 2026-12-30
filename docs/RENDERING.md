# Phaser rendering

Run `pnpm dev` and open the Vite URL. The rendering test below the multiplayer
counter shows three moving shapes. App loads PhaserDemo lazily behind
`import.meta.env.DEV`. Vite excludes that import and its dependencies from
the production build.

## Ownership and lifecycle

Pass a stable Phaser scene class to `<PhaserHost scene={DemoScene} />`.
React owns the parent div. After React commits it, the effect schedules
game creation in a microtask. StrictMode's initial cleanup cancels the
discarded setup before it can create a game. A scene class change or unmount
calls `game.destroy(true)`, which asks Phaser to release its resources and
remove the canvas on its next frame. A new mount creates a fresh game.

Phaser selects WebGL or Canvas automatically. The scene creates its shapes
and tweens once in `create()`. Phaser advances them without React state updates,
network messages or access to the authoritative simulation.

## Scaling

The logical canvas is always 1280 × 720. Its parent keeps a 16:9 aspect ratio
and fills the available width up to 160vh, limiting height to 90% of the
viewport. Phaser's FIT mode scales the display uniformly and CENTER_BOTH
centers it. Resize the window or switch orientation to check that the circle
stays round and the canvas retains its logical dimensions.

## Type compatibility

Phaser 3.90 references ActiveXObject in its legacy XML parser return type.
TypeScript 7's DOM types omit it. The web-only phaser-compat.d.ts declaration
keeps this result opaque and adds no runtime code. Recheck it on upgrades.
