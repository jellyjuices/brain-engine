# Track L: Looks

**Intent:** each owner's brain can look like their own, with no redesign of the app. A look is one token pack: name, mark, accent, grey tint, corners, shape set, shape softness, display font and mode. A one-time desktop setup helper picks it, and Settings changes it. See [settings.md](../intent/settings.md) and the spec [looks-spec.md](../design/brand/looks-spec.md).

**Done when:**

- No part and no semantic role names `seafoam` or a shape by name. Parts use `color-accent-*`, kind shape roles and `shape-mark`.
- Every radius token except `full` follows one `--radius-scale`.
- Every shape comes from a recipe and a softness. Seafoam keeps today's exact shapes.
- `lookVars(look)` makes every look variable. A brain with no `me/look.json` looks the same as today, to the pixel.
- `npm run contrast` passes for the five looks, light and dark. A custom accent of any hue passes 4.5:1 for `text-on-accent`.
- The app shows the saved look at start with no flash of the default look.
- The build writes the manifest name, colours and icons from the look.
- `ops/setup.sh` opens the setup helper on the desktop. It asks the setup and look questions once, and writes `me/look.json`.
- Settings has "Look": the mixer.

**Limits:** a look never changes layout, parts, body text, sizes, spacing, motion or words. Status and area colours stay the same in every look. The setup helper is desktop only and runs once. Owner words only: the screen never says theme, preset or token.

**Now:** one fixed look. 14 roles in `app/tokens/semantic.ts` and `add-input.module.css` name seafoam. `KIND_SHAPE` in `kind-icon.tsx` and four other parts name a shape. The shapes are fixed polygons. The app icon is a serif "b". Setup asks its questions in the terminal.

| # | Step | Size | Needs |
| --- | --- | --- | --- |
| L1 | Accent alias: `color.accent` in `app/tokens/primitives.ts` holds today's seafoam ramp. The 14 roles in `semantic.ts` and `--live-name` in `add-input.module.css` use `color-accent-*`. Check: `npm run tokens` gives the same hex for every role | Small | none |
| L2 | Shape roles and corners: `KIND_SHAPE` becomes `--shape-kind-<kind>` tokens that point at today's shapes. `add-panel`, `toast` and `area-swatch` use roles. `--radius-scale: 1` and each `radius-*` as `calc(<px> * var(--radius-scale))`. Check: the app tests pass and the built CSS resolves to the same values | Small | none |
| L3 | Shape generator: `app/tokens/shape-gen.ts` from [lab/shape-gen.ts](../design/brand/lab/shape-gen.ts), with the recipes and the three sets. Test `app/tokens/shape-gen.test.ts`: every polygon stays inside 0 to 100%, softness 0 gives the raw corners, and today's set is not used by Seafoam | Small | L2 |
| L4 | `app/tokens/look.ts`: the `Look` type, the five looks, `lookVars(look)` from [lab/looks.ts](../design/brand/lab/looks.ts), and the contrast guard. `check-contrast.ts` checks every look. Test `app/tokens/look.test.ts` | Medium | L1, L3 |
| L5 | Engine: `GET /api/look` and `PUT /api/look` (`mcp: false`) read and write `me/look.json`, with a schema check. A missing file returns Seafoam. Test with the `fixture.ts` brain | Small | none |
| L6 | App applies a look: read `localStorage`, then `/api/look`, set the variables on `:root` before the first paint. Load only the chosen display font. `mode` light or dark overrides the device. Update `.claude/rules/design-system.md` (it says there is no theme switch) | Medium | L4, L5, owner task J |
| L7 | `BrandMark` part: the glyph in the look's Add shape, plus the wordmark in the display font. Used in the app header. Stories for the five looks | Small | L6 |
| L8 | Build icons: `app/scripts/icons.mjs` reads the look and draws the mark for `icon.svg`, the PNG icons and the maskable icon. It writes the manifest `name`, `theme_color` and `background_color` | Medium | L7 |
| L9 | Settings "Look": `design-mock` of the mixer from the lab, then build. Saves with `PUT /api/look` | Medium | L6 |
| L10a | Setup helper page: a separate Vite entry `app/setup/`, desktop only, built to look and move like [setup-helper.html](../design/brand/setup-helper.html). The personality test: 8 questions, 8 temperaments, points as data in `setup/quiz.ts`. Progress bar, arrows, the mood layer and the look name. Ends on the real To-dos screen in the new look, with the dials. Spec: [setup-helper-spec.md](../design/brand/setup-helper-spec.md). Tests: scoring, look names, Back keeps answers | Medium | L4, owner task J |
| L10b | `brain setup`: a one-time server on `127.0.0.1` with a token. Serves L10a, opens the system folder dialog at `POST /setup/pick-folder`, takes `POST /setup/answers` and prints them for `ops/setup.sh`. `setup.sh` runs it when there is a desktop, and keeps today's terminal questions as the fallback. Writes `me/look.json`. Steps 2 and 3 are the one Cloudflare part from track M (door.md); the local model question is gone | Medium | L10a, H5, M3 |
