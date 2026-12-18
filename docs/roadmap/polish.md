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

| #   | Step                                                                                                                                                                                                                                                                                                                      | Size       | Needs          |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | -------------- |
| P5  | Visual sweep: the owner lists what looks off on a small screen, and agents fix it with `build-ui`                                                                                                                                                                                                                         | Small each | owner task E   |
| P23 | **Smooth drag on touch.** Built on `origin/claude/project-thread-f3hpc5`, review said no. Bring the `reorder-list` files onto `staging` without its version and decision changes. Add a clean-up for a list that goes away mid-drag (cancel the frame, clear the session), and tests for that, Escape and the edge scroll | Medium     | none           |
| P24 | **Priority icon by the tools**: `TagChevronIcon` in place of the flag, placed right after the format buttons with no gap (owner said, 2026-12-15)                                                                                                                                                                         | Small      | none           |
| P26 | **Remove pull to refresh.** Delete `app/src/components/pull-to-refresh/` and its use in Today, To-dos and `nav.ts` (owner said, 2026-12-18)                                                                                                                                                                               | Small      | none           |
| P25 | **Swipe moves like pages.** On To-dos, a sideways swipe drags the view with the finger and slides to the next view tab with a CSS animation (scroll snap or a transform), not a jump. Reduced motion skips the slide (owner said, 2026-12-18)                                                                             | Medium     | P26            |
| P27 | **Add note looks like a note.** In the Add panel, the Add note mode uses the note shape, not the journal entry shape (owner said, 2026-12-18)                                                                                                                                                                             | Small      | none           |
| P22 | Move a note: a "Move" row in the note options menu (after Add note). No route moves a whole note today, so it needs an engine route and a mock of where a note can go                                                                                                                                                     | Medium     | owner choice D |
