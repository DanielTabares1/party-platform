# UI components

The shared visual tokens and global layout rules live in
`apps/web/src/styles.css`. Use the `Button`, `TextInput`, `Panel` and
`ConnectionStatus` primitives exported by `apps/web/src/ui.tsx` for common
interface elements. Components take standard React button/input props; the
input requires a visible `label` and accepts an optional `error` message.

```tsx
import { Button, ConnectionStatus, Panel, TextInput } from "./ui";

<Panel title="Sala">
  <ConnectionStatus state="connected" label="Sala" />
  <TextInput label="Tu nombre" placeholder="Ej. Chispa" />
  <Button type="button">Listo</Button>
</Panel>
```

The connection status always includes a Spanish text label and an accessible
status role. Buttons and inputs have a 48-pixel minimum height, visible keyboard
focus, and disabled or validation states. Global styles honor
`prefers-reduced-motion`.

The development preview is available at `/` when running `pnpm dev`. It
includes the host and controller layout samples plus the existing Colyseus and
Phaser smoke tools. Vite's production build excludes the preview modules.

## Browser verification

Reviewed in Brave DevTools responsive emulation on 2026-12-31 at 1280x720,
1920x1080, 360x800 and 800x360. The host and controller samples reflowed at
each size; no horizontal overflow was visible. Mobile buttons and inputs
rendered at the declared 48-pixel minimum height. The controller stays in one
column in portrait and uses the compact two-column treatment in landscape.
The browser was at 125% zoom, with DevTools device emulation set to Fit to
window.

The browser's Colyseus smoke widget showed its expected connection failure
because only the web dev server was running. The automated Colyseus and Phaser
smoke tests passed in `pnpm check`. No external fonts or decorative assets are
loaded.
