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

The production application routes are `/` (main menu), `/host` (host entry)
and `/join` (player entry). Unknown paths render a not-found screen. In the
development server, `/__dev` opens the host and controller layout samples plus
the existing Colyseus and Phaser smoke tools. Vite's production build excludes
the development route and preview modules.

Once a host creates a room, `/host` transitions into the shared-screen lobby
without creating another room. Its sixteen fixed player slots render the
authoritative public room state, including duplicate nicknames and temporary
disconnection status. The local QR and printed join URL target `/join?code=…`;
`VITE_PUBLIC_WEB_URL` can provide a reachable HTTP or HTTPS frontend origin.
Loopback addresses are labeled as potentially unavailable to other devices.

Client-side navigation uses React Router links and does not reload the page.
Vite serves direct route requests and refreshes through its SPA fallback. A
future production static host must rewrite application routes to `index.html`
so direct navigation and refresh work there as well; no hosting configuration
is included in this milestone.

The main menu uses the existing color, type, spacing, radius and shadow tokens.
Its illustrative creatures are CSS shapes created for this screen, so they do
not load external assets. Navigation uses short CSS transitions and honors
`prefers-reduced-motion`.

## Browser verification

Reviewed in Brave DevTools responsive emulation on 2026-12-31 at 1280x720,
1920x1080, 360x800 and 800x360. The menu and entry routes fit at all four
sizes; no horizontal overflow was visible. At 800x360, the compact landscape
layout keeps both navigation actions and the original CSS illustration in
view. Host and controller samples also reflowed correctly. Mobile buttons and
inputs rendered at the declared 48-pixel minimum height. The browser was at
125% zoom, with DevTools device emulation set to Fit to window.

Direct navigation and refresh were checked on `/host` and `/join`. Clicking
from the menu to `/join` changed the route without a document request. Keyboard
focus uses the shared visible focus treatment; physical mobile devices were
not part of this browser review.

The browser's Colyseus smoke widget showed its expected connection failure
because only the web dev server was running. The automated Colyseus and Phaser
smoke tests passed in `pnpm check`. No external fonts or decorative assets are
loaded.

## Player admission (M2-005)

The mobile `/join` form accepts a six-character room code and a nickname of up
to 20 characters. `?code=�` pre-fills and uppercases the code. The form uses
the shared `TextInput`, `Panel`, `Button` and `ConnectionStatus` primitives.
After server admission and Colyseus connection, it shows the confirmed player
nickname, room connection and waiting message, with a working leave action.

Responsive browser verification of the admission form at 360x800 and 800x360
completed under M2-008. Automated rendering, frontend admission integration, and the
workspace checks are recorded in `docs/STATE.md`.

`Avatar` and `AvatarEditor` in `apps/web/src/Avatar.tsx` render the shared
renderer-independent `AvatarConfig` with locally authored CSS shapes. The
editor exposes only supported options, previews the draft, and submits it
explicitly. Public contracts contain option identifiers only, never arbitrary
colors or image data.

M2-006 browser review: the M2-008 Playwright review covered the host lobby
and player avatar editor at all four required viewport sizes.

## Lobby and avatar presentation (M2-008)

Occupied host slots now render larger avatars, nicknames and connection labels
for easier reading from the shared screen. The host lobby keeps its sixteen-slot
grid, server-generated room code and local QR. The player avatar editor continues
to use the existing 48-pixel choice and action targets across portrait and
landscape layouts.

## Digital controller buttons (M3-003)

`TouchButton` in `apps/web/src/TouchButton.tsx` uses native button semantics,
Pointer Events, pointer capture and independent active pointer IDs. It reports
press/release transitions, releases on cancellation, capture loss, blur, hidden
document, disable and unmount. `DigitalInputState` provides renderer-independent
button snapshots and change subscriptions. The `/__dev` route includes a
four-button controller preview and live digital state; this module is only
loaded in development builds.
