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
| P23 | **Smooth drag on touch.** Built on `origin/claude/project-thread-f3hpc5`, review said no. Bring the `reorder-list` files onto `staging` without its version and decision changes. Add a clean-up for a list that goes away mid-drag (cancel the frame, clear the session), and tests for that, Escape and the edge scroll | Medium     | none           |
| P25 | **A decision on Today opens its page.** Today draws a due decision as a to-do with a circle. Done and Move on it fail with "That to-do is gone", because no to-do line exists. Show it with no circle, and a tap opens the decision. Add "decision" to `TodayItem.kind` and drop the cast in `app/src/lib/notes/today.ts` | Small | none |
| P26 | **Four faults from the live sweep.** Brain > Reports: Today and This week open the report, not Goals (`router.ts`, `OLD_NAMES`). Hold a to-do and let go: nothing under the finger gets the tap (`use-long-press.ts`). By goal shows a to-do that sits in a goal's own note. An add with no time from the device gets the local day, not the UTC day (`capture/actions.ts`) | Medium | none |
| P27 | **Small words and rows from the live sweep.** Settings, offline: a waiting change shows its name, not a file path. Inbox groups by the day of the add. The Snooze toast names the day. The sync banner reads well for 1 note. The builder button that is off shows no "0 subjects". Find never shows "Capture" as a type. A table in a note shows as a table | Medium | none |
| P28 | **Five layout choices from the live sweep.** The "Added to" toast covers Skip in the builder. On a wide screen, Add opens at the bottom but Save is at the top left, the builder's glow stops at a hard edge, and Goals is narrower than the other pages. On the journal page, Add touches the Resource label. Mocks first, with `design-mock` | Medium | mock |
| P22 | Move a note: a "Move" row in the note options menu (after Add note). No route moves a whole note today, so it needs an engine route and a mock of where a note can go                                                                                                                                                     | Medium     | owner choice D |
