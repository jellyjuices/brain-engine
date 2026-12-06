# Track L: Looks

**Intent:** each owner's brain can look like their own. A look is one token pack (name, mark, accent, colour story, type, corners, shapes, surface). A setup quiz picks it, and Settings changes it. See [settings.md](../intent/settings.md) and the spec [looks-spec.md](../design/brand/looks-spec.md).

**Done when:**

- No part and no semantic role names `seafoam` or a shape by name. Parts use `color-accent-*`, `shape-mark` and `shape-badge`.
- Every radius token follows one `--radius-scale`.
- `lookToVars(look, mode)` makes every look variable. `npm run tokens` with the default look gives the same colours as today.
- `npm run contrast` passes for all five starter looks, light and dark. A custom accent of any hue passes 4.5:1 for `text-on-accent`.
- `brain serve` reads and saves `me/look.json` at `/api/look`. A brain with no file gets the default look.
- The app shows the saved look at start with no flash of the default look, and loads only the chosen fonts.
- The build writes the manifest name, colours and icons from the look.
- A new brain opens on the setup quiz. Every question can be skipped. "Start" saves the look.
- Settings has "Look": the mixer and "Take the quiz again".

**Limits:** a look never holds sizes, spacing, layout or motion. Area hues stay the same in every look. Owner words only: the screen never says theme, preset or token. Fonts ship with the app, so it works offline.

**Now:** one fixed look. 14 roles in `app/tokens/semantic.ts` and `add-input.module.css` name seafoam. Five parts name a shape. The app icon is a serif "b". Light and dark follow the device only.

| # | Step | Size | Needs |
| --- | --- | --- | --- |
| L1 | Accent alias: `color.accent` in `app/tokens/primitives.ts` holds today's seafoam ramp. The 14 roles in `semantic.ts` and `--live-name` in `add-input.module.css` use `color-accent-*`. `seafoam` stays only as the source of the alias. Check: `npm run tokens` gives the same hex for every role | Small | none |
| L2 | Corners and shape roles: `--radius-scale: 1` and each `radius-*` as `calc(<px> * var(--radius-scale))` (`full` stays). New roles `shape-mark` and `shape-badge` in `semantic.ts`. `kind-icon`, `area-swatch`, `add-panel`, `toast` use the roles where a shape is a look choice. Check: Storybook snapshots and the app tests pass with no change | Small | none |
| L3 | `app/tokens/look.ts`: the `Look` type, `defaultLook` (Field), the five starter looks in `app/tokens/looks/`, `lookToVars(look, mode)` (reuses `areaRamp` from `areas.ts` for the accent and support ramps), and the contrast guard. `build-tokens.ts` calls it for the default look. `check-contrast.ts` checks every starter look. Test `app/tokens/look.test.ts` | Medium | L1, L2 |
| L4 | Engine: `starter/me/look.json` (Field), `GET /api/look` and `PUT /api/look` (`mcp: false`) in `engine/src/interface/`, with a schema check. A missing file returns the default. Test with the `fixture.ts` brain | Small | none |
| L5 | App applies a look: read `localStorage`, then `/api/look`, set the variables on `:root` before the first paint. Load only the chosen `@fontsource` files. `mode` light or dark overrides the device. Update `.claude/rules/design-system.md` (it says there is no theme switch) | Medium | L3, L4, owner task J |
| L6 | `BrandMark` part: glyph (`lobes`, `letter`, `dot`) in the container shape, plus the wordmark in the display font. Used in the app header. Stories for the five looks | Small | L3, owner task J |
| L7 | Build icons: `app/scripts/build-icons.ts` reads the look and writes `icon.svg`, the PNG icons, the maskable icon and the manifest `name`, `theme_color` and `background_color`. Replaces the serif "b" | Medium | L6 |
| L8 | Settings "Look": `design-mock` of the mixer (name, accent hue, corners, shapes, type, glyph, mode), then build. Saves with `PUT /api/look` | Medium | L5, L6 |
| L9a | Setup quiz `design-mock`: welcome, 7 questions, reveal with "Try another" and "Change it myself", from [setup-quiz.html](../design/brand/setup-quiz.html) and the dial map in the spec | Medium | L6 |
| L9b | Build the quiz: a brain with no `me/look.json` opens on it. Skip keeps the default for that dial. "Start" saves the look. Settings can start it again | Medium | L8, L9a |
