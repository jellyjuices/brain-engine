# Track P: Polish and UX safety

**Intent:** the owner trusts the app on a low-energy day. Calm on the eyes, one way to do each thing, every add shows where it went and offers a fix. See [README](../intent/README.md) constraints 1, 2 and 8.

**Done when:**

- A to-do row matches the container it sits on, on every screen.
- The Add panel's subject chips show only a named subject or a sure guess. A half-typed word never shows a chip.
- The format buttons are ghost at rest. A button shows the pressed look while its format is on.
- Every app write (add, done, move, delete, edit) shows where it went, with Undo. Undo also works on a write still in the offline queue.
- No write loses data without a confirm or an Undo.
- Every screen has a loading, empty, error and offline state, in owner words.
- The manual list in [add-panel-behaviours.md](../design/add-panel-behaviours.md) holds after each style change.
- Deleting a note that others link to offers to remove those links too, in one Undo. No to-do or fact line is deleted by it.

**Limits:** design tokens only. Shared parts from `app/src/components/`. Owner words only.

**Now:** every "Done when" line is true in code. Writes go through `saveFlow` (toast names the place, Undo, offline queue). Part 1 of the layout choices (P28) and the toast above Skip (P28c) are on `main`.

**The wide screen.** Every page is built on `staging` (P28g, P28i and P28j, 2026-12-29), with the shared part `DesktopSplit` in `app/src/shell/split/`. Below 70rem, Brain and notes keep the one-part screens. The note property list ("When" for a journal entry, "Linked to" for the first Related line) saves through `PUT /api/notes/`. The T1 mock is deleted (git keeps it at `52070e08`). The rest is in [wide-screen-spec.md](../design/wide-screen-spec.md).

| #   | Step                                                                                                                                                                                                                                                                                                     | Size  | Needs   |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ------- |
| P22 | Move a note line: a fact, feeling or note line on a subject moves to another subject, as a to-do does (owner choice D, 2026-12-29; [brain.md](../intent/brain.md)). Reuse `POST /api/move-line` and the to-do move step (`todo-move-step.tsx`). A whole subject note never moves. The mock Q1 is in work | Small | mock Q1 |
