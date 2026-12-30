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

| #    | Step                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Size   | Needs |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ | ----- |
| P22a | **Move a line into a new subject.** `POST /api/move-line` takes a new subject (a name and a kind) in place of `into`, makes the subject note and moves the line in one logged change, so one Undo takes both back. Reuse the subject maker of the add path. Done when: an engine test moves a dated line into a new thing, and Undo removes both                                                                                                                                                                                                                                                       | Small  | none  |
| P22b | **Move a note line, the screen.** The mock is Q2, "Approved/Move a note line" in Storybook, `app/src/mocks/move-note-line.stories.tsx` (owner, 2026-12-29). A tap on a dated note line opens Edit, Move and Delete; Move reuses the to-do picker (`todo-move-step.tsx`, `SubjectPickerBody`). The line moves on this device at once, as `deleteFiledLine` does, and offline goes through the queue. A tap on the toast opens the subject that got the line, a new one too. A line with no date gets no Move. Done when: an app test moves a line, opens the subject from the toast and undoes the move | Medium | P22a  |
