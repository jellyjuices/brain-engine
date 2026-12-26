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

**Now:** every "Done when" line is true in code except the owner's small-screen check. Writes go through `saveFlow` (toast names the place, Undo, offline queue). Part 1 of the layout choices (P28) and the toast above Skip (P28c) are on `main`.

**The wide screen (P28e to P28i).** To-dos is built, with the shared part `DesktopSplit` in `app/src/shell/split/`. The mock is the spec for the look and the texts: T1, "Approved/Wide screen" in Storybook, `app/src/mocks/desktop.stories.tsx`. The owner approved it with small fixes on 2026-12-26. The rest is in [wide-screen-spec.md](../design/wide-screen-spec.md).

| #    | Step                                                                                                                                                                                                                                                                                                                                                                                                                            | Size   | Needs             |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ----------------- |
| P28e | **Inbox on a wide screen.** An open row never files itself                                                                                                                                                                                                                                                                                                                                                                      | Small  | none              |
| P28f | **Goals on a wide screen**                                                                                                                                                                                                                                                                                                                                                                                                      | Small  | none              |
| P28g | **Brain and notes on a wide screen**                                                                                                                                                                                                                                                                                                                                                                                            | Medium | U2d, U7g          |
| P28h | **Search on a wide screen**                                                                                                                                                                                                                                                                                                                                                                                                     | Small  | none              |
| P28i | **Settings on a wide screen.** Then delete the T1, B1, E1 and E2 mocks                                                                                                                                                                                                                                                                                                                                                          | Small  | P28e to P28h, U2e |
| P29  | **Events on Today.** The Today view of To-dos shows each open event on its own day, with no circle. A tap opens the event. A past event does not show as overdue. Reuse the row of a decision (`decision-row.tsx`), in `localView` and in `GET /api/todos`. The older `/today` screen draws an event with a circle: fix it too, or delete the screen if nothing opens it. Update the Event line in `starter/.schema/types.yaml` | Small  | none              |
| P22  | Move a note: a "Move" row in the note options menu (after Add note). No route moves a whole note today, so it needs an engine route and a mock of where a note can go                                                                                                                                                                                                                                                           | Medium | owner choice D    |
