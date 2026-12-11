# Intent: Looks

**Intent:** each brain can look like its owner's own, with no redesign.

## Problem

- Each owner runs their own brain, but every brain looks the same.
- A theme that changes layout or words makes the app harder to learn and to build.

## Aims

1. A look is one small pack of values: the name and mark, the accent colour, the grey tint, the corners, the shapes, the title font, and light or dark.
2. A one-time setup helper on a desktop picks the first look.
3. Settings changes the look later.
4. The app, its icon and its name follow the look.

## User

The owner, once at setup, and later when they want a change.

## Constraints

- A look never redesigns the app. Layout, parts, body text, sizes, spacing, motion and words stay the same in every brain.
- Status colours stay the same in every look, because they carry meaning.
- The look is saved in the brain as `me/look.json`. The routes are `GET` and `PUT /api/look`. They are not MCP tools.
- The server checks each value before it saves. A bad value is refused with the reason.
- Every look passes the contrast check (`npm run contrast`).
- Spec: [looks-spec.md](../design/brand/looks-spec.md). Track: [looks.md](../roadmap/looks.md).

## Not built yet

This file is the intent. The app does not do these parts yet. The step IDs are in [roadmap.md](../roadmap.md).

- The app applies a saved look. Step L6.
- The mark, the icons and the app name from the look. Steps L7 and L8.
- The Look part in Settings. Step L9.
- The setup helper. Steps L10a and L10b.
- Built today: the look type and the five looks in `app/tokens/look.ts`, the contrast check, and the two routes.
