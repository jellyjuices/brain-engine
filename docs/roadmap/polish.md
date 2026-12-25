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

**Now:** every "Done when" line is true in code except the owner's small-screen check. Writes go through `saveFlow` (toast names the place, Undo, offline queue).

| #   | Step                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Size   | Needs                          |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------------------------------ |
| P28 | **Layout choices from the live sweep.** Part 1, on `staging`: on a wide screen Save comes down to the box (owner said yes to N1, no to N2, 2026-12-25), and a page that is not a top-level page has no bottom nav (owner, 2026-12-25, in place of R1). Part 2: desktop pages get one new design, mock T1, in place of P1, Q1 and Q2 (owner, 2026-12-25). In T1 a tap on a to-do shows the to-do beside the list, and one more tap opens its note: change [to-dos.md](../intent/to-dos.md) first if the owner says yes. An open Inbox row must never file itself. Part 3: the "Added to" toast covers Skip in the builder, mock M1 | Medium | owner task A for parts 2 and 3 |
| P29 | **Events on Today.** The Today view of To-dos shows each open event on its own day, with no circle. A tap opens the event. A past event does not show as overdue. Reuse the row of a decision (`decision-row.tsx`), in `localView` and in `GET /api/todos`. The older `/today` screen draws an event with a circle: fix it too, or delete the screen if nothing opens it. Update the Event line in `starter/.schema/types.yaml`                                                                                                                                                                                                   | Small  | none                           |
| P22 | Move a note: a "Move" row in the note options menu (after Add note). No route moves a whole note today, so it needs an engine route and a mock of where a note can go                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Medium | owner choice D                 |
