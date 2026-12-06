# Track E: Engine upkeep

**Done when:**

- fallow lists no unused exports in `engine/`.
- No test is skipped, and no test has `if` or `for` in it.
- Goals, subgoals and decisions come from the API. The app never edits a goal note by hand.
- Intake asks "What is X?" only about a name: never about a common word or a feeling word. The second-mention offer and the `brain check` warning follow the same rule.
- No intent doc names a command that `brain` does not have.

| # | Step | Size | Needs |
| --- | --- | --- | --- |
| E11 | The goal page pencil still opens the whole goal note in the note editor. Decide with U6 | Small | U6 |
| E12 | A repeat history line shows its raw `re [Subject](path)` text on the note page. Draw it as a link | Small | none |
| E13 | Flaky under load: "when offline the change waits" in `goal-fields.test.tsx` and the offline decline in `goal-ideas.test.tsx`. Cause not found. Also "stays on the last step..." in `goal-build.test.tsx` (about 1 run in 7): `go("/goals")` races the path check. Rename that test: it says "the Mac" | Small | none |
| E14 | Flaky: "moves the same sheet to the next row with its own server guess after a sort" in `inbox-server-guess.test.tsx` (a tap hits `pointer-events: none` left by the closing sheet) and "sorts a capture into a subject for today" in `inbox-sheet.test.tsx`. Wait for the sheet to settle before each tap | Small | none. Run failed; fix run `e14-fix` queued |
| E16 | A capitalised word that is not a subject, in the middle of a sentence or never written in lower case in the notes, still gets a question, an offer and a `brain check` warning. A list of such words in `me/settings.yaml`, read by `namesIn` | Small | owner choice I |
| E17 | Intent docs name `brain add` and `brain undo` ([helpers.md](../intent/helpers.md), [to-dos.md](../intent/to-dos.md), [me-and-intake.md](../intent/me-and-intake.md)). `brain` has neither now. Check what the `add` and `undo` tools do, then fix the lines. Docs only | Small | none |
