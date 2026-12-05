# Track E: Engine upkeep

**Done when:**

- fallow lists no unused exports in `engine/`.
- No test is skipped, and no test has `if` or `for` in it.
- Goals, subgoals and decisions come from the API. The app never edits a goal note by hand.

| # | Step | Size | Needs |
| --- | --- | --- | --- |
| E11 | The goal page pencil still opens the whole goal note in the note editor. Decide with U6 | Small | U6 |
| E12 | A repeat history line shows its raw `re [Subject](path)` text on the note page. Draw it as a link | Small | none |
| E13 | Flaky under load: "when offline the change waits" in `goal-fields.test.tsx` and the offline decline in `goal-ideas.test.tsx`. Cause not found. Also "stays on the last step..." in `goal-build.test.tsx` (about 1 run in 7): `go("/goals")` races the path check. Rename that test: it says "the Mac" | Small | none |
| E14 | Flaky once in the full gates (2026-12-04): "moves the same sheet to the next row with its own server guess after a sort" in `inbox-server-guess.test.tsx`. The tap on "Sort to Garage" hit `pointer-events: none` on the body, left by the closing Radix sheet. Wait for the sheet to settle before the tap. Also flaky once in the lean gates (2026-12-05): "sorts a capture into a subject for today" in `inbox-sheet.test.tsx`; it passes alone | Small | none |
