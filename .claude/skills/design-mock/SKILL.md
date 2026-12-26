---
name: design-mock
description: "Proposes a UX or UI change in brain-engine as Storybook mock stories built from the real parts, then runs feedback rounds with the owner. Use when the owner asks to propose a flow, mock something up or show options, or brings a UX problem to look into before building. Not for building the approved design: use build-ui."
---

# Design mock

The rules for every mock are in `.claude/playbook/mocks.md`: when a mock is needed, labels (`A1`, `A2`), one interactive mock with all states, how many options, hand-off and feedback. Read it first. This skill adds only the brain-engine facts.

## Steps

1. Read `.claude/rules/web-ui.md` (the parts table, Experience and Words on screen) and the intent doc for the area in `docs/intent/`.
2. Read the real screen and parts the idea touches. Name what exists today in one line each. Reason: the owner rejects any mock that redraws a crafted part.
3. Find the slot the idea fits into: an existing sheet, step, toast, drawer or row.
4. Build one story per label in `app/src/mocks/<topic>.stories.tsx`. Use only real parts from `components/` and `shell/`.
5. Run `npm run typecheck`, `npm run lint` and `npm run format:check`. Fix what fails.
6. Hand off as the playbook says. The owner runs `npm run storybook`. Then stop.

## Brain-engine rules

- Never start Storybook, a dev server or a headless browser. Never take screenshots.
- When feedback teaches a general rule, add one line to Experience or Words on screen in `web-ui.md`.
- Words follow Words on screen in `web-ui.md`.

## When the owner approves

Do the steps in "When the owner approves" of `.claude/playbook/mocks.md`. The brain-engine facts:

- The story title changes from "Mocks/<Topic>" to "Approved/<Topic>". `storySort` in `app/.storybook/preview.tsx` holds the order of the groups.
- The `build-ui` skill builds the steps.
- `rm` is blocked for agents in `.claude/settings.json`. When the build lands, give the owner the list of mock files to delete.
