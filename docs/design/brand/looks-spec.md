# Looks: brand and theme engine

Status: draft for the owner, 2026-12-06. Roadmap track: [L: Looks](../../roadmap/looks.md).

Each owner runs their own brain, so each brain can look different. A **look** is one small token pack. The app reads the pack and nothing else. A new look needs no change to any screen.

## Design artifacts

| File | What it shows |
| --- | --- |
| [brand-guidelines.html](brand-guidelines.html) | The refined default brand: the new mark, the colour story, type, shapes, the app icon and an Inbox screen. Try the shape and colour buttons |
| [looks.html](looks.html) | The eight dials, five starter looks on the same screens, a mixer, and the quiz to dial map |
| [setup-quiz.html](setup-quiz.html) | A quick mock of the welcome, two quiz questions, the reveal and the first Inbox |

Open a file in a browser. Each file is one page with no build step.

## Review of the current direction

What stays:

- The three font roles: display serif, hyperlegible body, mono numbers. Atkinson Hyperlegible Next stays the body font in most looks, because it is easy to read on a low-energy day.
- The OKLCH ramps. `app/tokens/areas.ts` already makes a full ramp from one hue. The accent can use the same code.
- The semantic layer in `app/tokens/semantic.ts`. Screens use roles such as `background-accent`, never raw colours. This is what makes looks cheap.
- The organic clip-path shapes in `app/tokens/shapes.ts`.

What changes:

- **The logo.** The plain serif "b" goes. The new mark is two lobes (two halves of a brain that also read as a "B") inside a container shape. The container takes the look's shape and the look's accent. The wordmark is the brain's own name in the display font, so "Brain" is only the default name.
- **The accent is not hard-coded.** 14 semantic roles and one part (`add-input.module.css`) point at `color-seafoam-*` by name. They must point at `color-accent-*`, and the accent ramp must come from the look.
- **Radius is one dial.** Today there are 5 fixed values. They become `calc(<base> * var(--radius-scale))`. `full` stays `999px`.
- **Shapes get roles.** Five parts ask for a shape by name today (`kind-icon`, `area-swatch`, `add-panel`, `toast`, the token stories). They must ask for `shape-mark` and `shape-badge`, not for `shape-cookie`. The look maps each role to one shape from its set.
- **Fonts get a short list.** A look picks each role from a list of fonts that ship with the app, so the app still works offline.

## The look pack

One JSON file, `me/look.json` in the brain folder. The brain's git keeps its history. `starter/me/look.json` holds the default look, Field.

```json
{
  "version": 1,
  "brand": { "name": "Brain", "glyph": "lobes", "container": "squircle" },
  "palette": { "accent": { "hue": 165, "chroma": 0.11 }, "support": [85, 25, 230, 115], "neutralHue": 180 },
  "type": { "display": "hedvig", "body": "atkinson", "number": "space-mono" },
  "radius": { "scale": 1 },
  "shape": { "set": "organic" },
  "surface": { "texture": true, "glow": true },
  "mode": "auto"
}
```

| Field | Values |
| --- | --- |
| `brand.name` | 1 to 14 characters. The wordmark, the PWA name, the tab title |
| `brand.glyph` | `lobes`, `letter` (first letter of the name), `dot` |
| `brand.container` | A shape name from `app/tokens/shapes.ts` |
| `palette.accent` | OKLCH hue 0 to 359, chroma 0.04 to 0.16 |
| `palette.support` | 4 hues for chips and statuses (late, check, waiting, danger) |
| `palette.neutralHue` | The tint of the greys. Chroma stays under 0.012 |
| `type.*` | An id from the font list below |
| `radius.scale` | 0 to 1.5 |
| `shape.set` | `organic`, `geometric`, `plain` |
| `surface` | Texture and glow on or off |
| `mode` | `auto` (follow this device), `light`, `dark` |

Area hues (Health, Money and the rest) do not change with the look. They mean the same thing in every brain.

### Font list (first pass)

| Id | Role | Font |
| --- | --- | --- |
| `hedvig` | display | Hedvig Letters Serif (now) |
| `fredoka` | display | Fredoka |
| `plex-serif` | display | IBM Plex Serif |
| `young-serif` | display | Young Serif |
| `grotesk` | display, body | Space Grotesk |
| `atkinson` | body | Atkinson Hyperlegible Next (now) |
| `plex-sans` | body | IBM Plex Sans |
| `space-mono` | number | Space Mono (now) |
| `plex-mono` | number | IBM Plex Mono |
| `jetbrains` | number | JetBrains Mono |

Each font is a `@fontsource` package. The app loads only the files of the chosen fonts.

## How the engine applies a look

1. `app/tokens/look.ts` holds `lookToVars(look, mode)`. It returns the CSS variables for a look: the accent ramp (same code as `areaRamp`), the support ramps, the neutrals, `--radius-scale`, the font families and the shape roles.
2. `npm run tokens` calls `lookToVars` with the default look, so the built CSS is Field. A brain with no `look.json` looks the same as today.
3. `brain serve` reads `me/look.json` and serves it at `GET /api/look`, and saves it at `PUT /api/look`. Both are `mcp: false`.
4. At start, the app reads the look from `localStorage`, then from `/api/look`. It sets the variables on `:root`. Reading `localStorage` first stops a flash of the default look.
5. `npm run build` reads the look and writes the manifest `name`, `theme_color`, `background_color` and the icons (SVG, then PNG at 192, 512 and maskable 512). A new look shows on the home screen after the next deploy. Inside the app it shows at once.

### Guards

- `npm run contrast` checks every starter look, light and dark.
- For a custom accent, `lookToVars` moves the accent lightness until `text-on-accent` on `background-accent` passes 4.5:1. The owner can pick any hue. They cannot pick an unreadable one.
- Sizes, spacing, layout and motion are never in a look. A look cannot break a layout.

## Starter looks

| Look | Accent | Shapes | Type | Corners | Glyph |
| --- | --- | --- | --- | --- | --- |
| Field (default) | seafoam | organic, squircle mark | Hedvig, Atkinson, Space Mono | 1.0 | lobes |
| Mochi | soft pink | organic, puff mark | Fredoka, Atkinson, Space Mono | 1.5 | letter |
| Ledger | ink blue | geometric, octagon mark | IBM Plex trio | 0.25 | lobes |
| Grove | moss | organic, clover mark | Young Serif, Atkinson, JetBrains Mono | 0.75 | dot |
| Signal | black and coral | geometric, burst mark | Space Grotesk, Space Mono | 0 | lobes |

## The setup quiz

The first open of a new brain shows a short quiz in the style of a game personality quiz. One question at a time. Each answer turns one dial. The last screen says "Your brain is..." and shows the name, the mark, the colours and a sample Inbox. "Start" saves `me/look.json`.

| # | Question | Dial |
| --- | --- | --- |
| 1 | Pick a place to think | Accent and support hues |
| 2 | How do you like your notes? | Corners |
| 3 | Pick a stone from the path | Shapes and container |
| 4 | Which book would you open? | Type |
| 5 | Morning or night? | Mode |
| 6 | Calm or lively? | Surface |
| 7 | What do we call your brain? | Name and glyph |

Rules for the quiz:

- Every question has "Skip". A skipped dial keeps the Field value.
- The reveal has "Try another" (one dial changes at random) and "Change it myself" (opens the mixer).
- The quiz runs once. Settings has "Look" with the same mixer and "Take the quiz again".
- The quiz uses the owner words. It never says theme, preset or token on screen.

## What this changes in the intent

[settings.md](../../intent/settings.md) said "No theme settings". It now says the owner can change the brain's look. This is the one look setting. It changes how the app looks, never how the brain works.
