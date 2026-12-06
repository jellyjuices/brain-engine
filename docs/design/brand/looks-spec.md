# Looks: brand and theme engine

Status: draft for the owner, second round, 2026-12-06. Roadmap track: [L: Looks](../../roadmap/looks.md).

Each owner runs their own brain, so each brain can look a little different. A **look** is one small token pack. The app reads the pack and nothing else. **A look never redesigns the app.** Layout, parts, body text, sizes, spacing, motion and words stay the same in every brain.

## Design artifacts

| File | What it shows |
| --- | --- |
| [lab.html](lab.html) | Built from the real parts in `app/src`. Shapes with a softness dial, three shape sets, five looks on the real To-dos screen, and a mixer. Source and build: [lab/](lab/) |
| [setup-helper.html](setup-helper.html) | The one-time desktop setup helper. Add `#step-6`, `#step-10` or `#step-10-open` (dials open) to the address to jump ahead |
| [brand-guidelines.html](brand-guidelines.html) | Juice's first draft of the mark (two lobes in a shape) and the colour story. Its Inbox screen is not the app. Use it only for the mark |

Open a file in a browser. Rebuild the lab after a change in `app/src`: `node docs/design/brand/lab/build.mjs`.

## The dials

| Dial | Pack field | What it changes | Stays the same |
| --- | --- | --- | --- |
| Name | `brand.name` | Wordmark, PWA name, tab title | |
| Mark | `brand.glyph` | The glyph in the mark. The container is the look's Add shape | |
| Accent | `palette.accent.hue`, `.chroma` | The seafoam ramp today (14 roles) | Status colours (late, check, danger). They carry meaning |
| Grey tint | `palette.neutralHue` | The hue of the neutral ramp, chroma under 0.01 | Lightness of every grey |
| Corners | `radius.scale` | `radius-sm` to `radius-xl` | `radius-full` |
| Shape set | `shape.set` | Which shape each kind gets | Which kinds have a shape |
| Softness | `shape.softness` | How round the corners of every shape are | The shape's outline |
| Display font | `type.display` | Page titles and section titles | Body text stays Atkinson Hyperlegible Next. Numbers stay Space Mono |
| Mode | `mode` | `auto`, `light` or `dark` | |

Area hues do not change with the look. They mean the same thing in every brain.

## Shapes: sets and softness

Today each kind has one fixed clip-path in `app/tokens/shapes.ts`. These are fixed polygons, so they cannot get harder or softer.

The lab builds each shape from its corners instead ([lab/shape-gen.ts](lab/shape-gen.ts)):

1. A recipe gives the corners: a star (points, inner radius), a regular polygon (sides) or a list of points.
2. `roundCorners` puts a circular arc on each corner. The arc radius is the softness. Each arc is cut to half the shorter edge, so a soft shape never folds over.
3. The result scales to fill its box and becomes a `polygon()` clip-path.

Softness is a stepped dial from 0 to 10. Step 0 is 0.015 and step 10 is 0.3, as a share of the shape's width. Each step adds 0.0285. The four named steps in the lab are `cut` (0), `firm` (2), `soft` (4) and `plush` (7).

Corners is a stepped dial from 0 to 5. Step 0 is a scale of 0.25 and step 5 is 1.5. Each step adds 0.25. Step 3 (1.0) is the app today.

| Shape set | Idea | Add, To-do, Journal, Person, Place, Thing, File, Intake, Other |
| --- | --- | --- |
| Today's set | The shapes the app uses now | cookie, scallop, blossom, egg, clover, puff, hexagon, flower, circle |
| Counted corners | A plain figure per kind | octagon, square, pentagon, circle, house, hexagon, page, diamond, triangle |
| Stars | One family. Kinds differ by number of points | 10, 4, 5, 16, 3, 6, 8, 7, 12 points |

The Seafoam look keeps today's exact shapes, so the default app does not change by one pixel. Other looks use the generator. The circle and the egg have no corners, so softness does not change them.

The mark's container is the look's Add shape at the look's softness. So the logo always matches the Add button.

## Five looks

Each look is named for a place people kept notes before they had a brain. The colour comes from that place's material.

| Look | Accent | Grey tint | Shapes | Softness | Corners | Display |
| --- | --- | --- | --- | --- | --- | --- |
| Seafoam (default) | today | today | today, exact | as built | 1.0 | Hedvig Letters Serif |
| Fridge door | tomato red, hue 32 | cold enamel, 235 | stars | plush | 1.25 | Fredoka (alphabet magnets) |
| Receipt | faded thermal lilac, 300 | 300 | counted corners | cut | 0.25 | Space Mono (till printer) |
| Glovebox | dashboard amber, 72 | dark plastic, 255 | counted corners | firm | 0.5 | Barlow Condensed (car manual) |
| Steamed mirror | pale aqua, 205 | fog, 215 | today's set | plush | 1.5 | Hedvig Letters Serif |

New font packages: Fredoka and Barlow Condensed for looks, Courier Prime for the setup helper. Space Mono and Hedvig ship today.

## The look pack

One JSON file, `me/look.json` in the brain folder. The brain's git keeps its history. A brain with no file gets Seafoam.

```json
{
  "version": 1,
  "brand": { "name": "Ottilie", "glyph": "lobes", "lookName": "The Scrappy Key Jangler" },
  "palette": { "accent": { "hue": 62, "chroma": 1.3 }, "neutralHue": 62 },
  "radius": { "step": 1 },
  "shape": { "set": "polygons", "softness": 2 },
  "type": { "display": "barlow-condensed" },
  "mode": "dark"
}
```

`chroma` is a factor on the default chroma ramp (0.3 to 1.6). `glyph` is `lobes`, `letter` or `dot`. `radius.step` (0 to 5) and `shape.softness` (0 to 10) store the step, not the value, so the pack stays on the dial.

## How the engine applies a look

1. `app/tokens/look.ts`: `lookVars(look)` returns CSS variables. It overrides the accent ramp, the neutral ramp, the radius tokens, `--font-display` and the shape tokens. The lab's [looks.ts](lab/looks.ts) is the first draft.
2. The app sets these variables on `:root`. The semantic roles are declared on `:root` too, so they pick up the new values with no other change. The lab proves this on the real parts.
3. `brain serve` reads `me/look.json` at `GET /api/look` and saves it at `PUT /api/look` (`mcp: false`).
4. At start the app reads the look from `localStorage`, then from `/api/look`, so the default look never flashes.
5. `npm run build` writes the manifest and the icons from the look. The home screen icon changes after the next deploy. Inside the app the look changes at once.
6. Guard: for a custom accent, `lookVars` moves the accent lightness until `text-on-accent` on `background-accent` passes 4.5:1. `npm run contrast` checks the five looks, light and dark.

## The setup helper

A separate, one-time flow on a desktop screen. It is not part of the phone app.

- It runs once, on the computer that will be the home server, when the owner runs `ops/setup.sh`.
- It is desktop only: 1280 px wide or more. On a small screen it shows one line: "Open this on the computer that runs setup."
- `setup.sh` starts it with `brain setup`, a small server on `127.0.0.1` that stops when the helper ends. It hands the answers back to `setup.sh`, which makes the folder and the config. Then it writes `me/look.json`.
- It never comes back. Settings has "Look" for later changes.

The look: a dark ground with the app's own grain noise and nothing else. The questions sit in the centre, with no box, in a typewriter face that types itself out. Buttons are plain, with number keys 1 to 4. After question 4, a second layer of grain in the light colour the owner picked drifts slowly across the screen. At the end the text moves left and the real To-dos screen appears in the new look.

| # | Question | Sets |
| --- | --- | --- |
| 1 | Where should your notes live? (`~/brain`) | Brain folder |
| 2 | Set up the phone app now? | Runs `ops/phone.sh` or skips it |
| 3 | Sort with a local model? | Home helper on or off |
| 4 | It is late. One light is still on in the house. What colour is it? | Accent and grey tint |
| 5 | You find a box of old notes. What are the edges like? | Softness and corners |
| 6 | What is in your coat pocket right now? | Shape set |
| 7 | Whose handwriting do you read without trying? | Display font |
| 8 | When will you come here most? | Mode |
| 9 | It needs a name. What will you call it? | Name |

Every look question can be left as it is. A skipped dial keeps the Seafoam value.

### The last screen

- It says "This is <name>." and gives the look a name from its accent colour: a food or drink of that colour, often from another country, such as "Tangerine Dream", "Yuzu Sorbet" or "Ube Halaya". "Another name" picks the next name of the same colour. When the owner moves the light colour dial, the name follows. The name is saved as `brand.lookName`.
- "Change it myself" opens the dials: light colour (hue), shape softness (0 to 10), corners (0 to 5), shapes, title font and name. The real To-dos screen changes as each dial moves.
- "Open <name>" saves the pack and opens the app.

Look names by accent hue (OKLCH):

| Hue below | Names |
| --- | --- |
| 20 | Raspberry Kulfi, Rose Lassi, Strawberry Mochi, Pink Peppercorn |
| 45 | Blood Orange Spritz, Pomegranate Molasses, Paprika and Salt, Campari Soda |
| 75 | Tangerine Dream, Honey Butter Oats, Apricot Jam, Saffron Rice, Dulce de Leche |
| 105 | Yuzu Sorbet, Lemon Posset, Turmeric Milk, Pastel de Nata |
| 135 | Olive Oil Cake, Pistachio Gelato, Lime Leaf, Green Olive Brine |
| 165 | Matcha Latte, Pandan Cake, Moroccan Mint Tea, Shiso Leaf |
| 200 | Celadon Bowl, Mint Chip, Jade Oolong, Sea Grape |
| 235 | Butterfly Pea Tea, Cornflower Milk, Blue Curaçao, Glacier Water |
| 265 | Blueberry Kefir, Blue Corn Tortilla, Indigo Batik, Bilberry Pie |
| 300 | Ube Halaya, Taro Bubble Tea, Lavender Shortbread, Violet Pastille |
| 335 | Plum Wine, Hibiscus Agua Fresca, Beetroot Latte, Black Grape Soda |
| 360 | Guava Paste, Rhubarb Fool, Dragon Fruit Bowl, Pink Lemonade |

## What this changes in the intent

[settings.md](../../intent/settings.md) says the look is the one style setting. It changes how the app looks, never how the brain works.
