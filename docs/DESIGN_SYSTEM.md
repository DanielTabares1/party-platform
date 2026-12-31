
# Design System

Status: Initial
Working title: Party Platform

## Visual direction

Cartoon Chaos.

A colorful, expressive and playful arcade party game
designed for friends and families.

The experience should feel like a video game,
not an administrative dashboard or business application.

## Design principles

- Playful and expressive.
- Clear visual hierarchy.
- Large, recognizable interactive elements.
- Immediate interaction feedback.
- Minimal reading during gameplay.
- Comfortable viewing from a distance.
- Consistent visual identity across minigames.
- Accessible without relying exclusively on color.

## Target displays

### Host

- Shared television, monitor or projector.
- Landscape-first layout.
- Reference resolution: 1280x720.
- Primary aspect ratio: 16:9.
- Important information must remain readable from a distance.
- Support larger resolutions without breaking layouts.

### Controller

- Mobile-first interface.
- Support portrait and landscape orientations.
- Adapt the layout to the current controller type.
- Minimum recommended touch target: 48x48 CSS pixels.
- Avoid unnecessary scrolling during gameplay.
- Account for mobile safe areas.
- Do not require hover interactions.

## Color palette

### Brand colors

- Purple: #8B5CF6
- Yellow: #FBBF24
- Teal: #2DD4BF
- Coral: #FB7185
- Light lavender: #C4B5FD

### Neutral colors

- Background: #17152B
- Surface: #24213D
- Elevated surface: #30294D
- Primary text: #FFFFFF
- Secondary text: #C7C3DB
- Dark text: #17152B

### Semantic colors

- Success: #34D399
- Warning: #FBBF24
- Error: #FB7185
- Information: #60A5FA

Use semantic design tokens instead of hardcoded
colors inside reusable components.

Verify text contrast for every foreground and
background combination.

## Typography

- Bold, rounded and expressive display typography.
- Highly readable body typography.
- Large headings with clear hierarchy.
- Avoid thin font weights.
- Use locally available or bundled licensed fonts.
- Do not depend on external font services at runtime.

Suggested initial typography:

- Display: rounded sans-serif, heavy weight.
- Body: readable sans-serif, medium or regular weight.

Final typefaces may be selected later.

## Spacing

Use a consistent spacing scale based on 4 pixels.

Values:

- 4
- 8
- 12
- 16
- 24
- 32
- 48
- 64

## Component style

### Buttons

- Large touch-friendly surfaces.
- Rounded corners.
- Bold labels.
- Clear pressed, disabled and focus states.
- Subtle physical depth using shadows.
- Visible interaction feedback.

### Panels

- Rounded surfaces.
- Clear grouping of relevant information.
- Minimal decorative borders.
- Avoid excessive nested cards.
- Avoid unnecessary labels or explanatory text.

### Player indicators

- Recognizable player identity.
- Consistent assigned color.
- Readable nickname.
- Connection state represented by both
  visual indicators and text or symbols.

## Motion

- Short, playful transitions.
- Subtle bounce effects for successful interactions.
- Clear pressed feedback.
- Avoid excessive continuous animation.
- Respect prefers-reduced-motion.
- Animations must not block user actions.

## Characters

- Original customizable creatures.
- Simple and recognizable silhouettes.
- Expressive faces.
- Distinct body colors.
- Modular cosmetic elements.
- Consistent scale and visual proportions.

Do not reproduce characters or assets from existing games.

Character illustrations will be defined separately.

## Accessibility

- Maintain readable text contrast.
- Support keyboard navigation where appropriate.
- Provide visible focus indicators.
- Never communicate connection or error states by color alone.
- Respect reduced motion preferences.
- Avoid information that depends exclusively on sound.

## Assets and offline compatibility

- Assets must be bundled locally.
- Do not require external image or font services.
- Use original or appropriately licensed assets.
- Document asset origins when applicable.

The complete local experience must remain usable
without an internet connection.

## Localization

- Initial user-facing language: Spanish.
- Use consistent terminology.
- Avoid deeply embedding text into graphical assets.
- Prepare for future localization without introducing
  unnecessary internationalization infrastructure.

## Non-goals

- Exact imitation of existing video games.
- Complex theme customization.
- Dark and light theme switching.
- Full character asset library in the initial milestone.
- Generic enterprise dashboard styling.
