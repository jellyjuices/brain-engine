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

**Now:** every "Done when" line is true in code except the owner's small-screen check. Writes go through `saveFlow` (toast names the place, Undo, offline queue). Part 1 of the layout choices (P28) is on `staging`.

**The wide screen (P28d to P28i).** The mock is the spec for the look and the texts: T1, "Approved/Wide screen" in Storybook, `app/src/mocks/desktop.stories.tsx`. The owner approved it with small fixes on 2026-12-26. The rest is in [wide-screen-spec.md](../design/wide-screen-spec.md).

**The toast above Skip (P28c).** What mock M1 cannot show:

- The rule is for each page where Skip sits above the main button. Today that is steps 2 and 3 of the builder (`screens/build/`). A page with no Skip keeps the toast where it is today.
- `WizardStepFoot` marks its footer when it shows Skip above the button. `components/toast/toast.module.css` reads that mark with `:has()`, as `.low` does now for the Add panel. The builder and `saveFlow` do not change.
- All toasts move, also the error and offline toasts. The words and Undo stay as they are today.
- Done when: a test shows the mark on steps 2 and 3 and not on step 1, a CSS test in `app/test/components/toast/` finds the rule, and the "Toasts" part of [add-panel-behaviours.md](../design/add-panel-behaviours.md) has the new rule. Then delete the M1 mock.

| #    | Step                                                                                                                                                                                                                                                                                                                                                                                                                            | Size   | Needs             |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ----------------- |
| P28d | **To-dos on a wide screen.** The shared part that shows a list and the open thing side by side, used first on To-dos                                                                                                                                                                                                                                                                                                            | Medium | none              |
| P28e | **Inbox on a wide screen.** An open row never files itself                                                                                                                                                                                                                                                                                                                                                                      | Small  | P28d              |
| P28f | **Goals on a wide screen**                                                                                                                                                                                                                                                                                                                                                                                                      | Small  | P28d              |
| P28g | **Brain and notes on a wide screen**                                                                                                                                                                                                                                                                                                                                                                                            | Medium | P28d, U2d, U7g    |
| P28h | **Search on a wide screen**                                                                                                                                                                                                                                                                                                                                                                                                     | Small  | P28d              |
| P28i | **Settings on a wide screen.** Then delete the T1, B1, E1 and E2 mocks                                                                                                                                                                                                                                                                                                                                                          | Small  | P28e to P28h, U2e |
| P28c | **Toast above Skip.** The mock is the spec for the look: M1, "Approved/Layout choices" in Storybook, `app/src/mocks/layout.stories.tsx` (owner said yes, 2026-12-26). See "The toast above Skip" below                                                                                                                                                                                                                          | Small  | none              |
| P29  | **Events on Today.** The Today view of To-dos shows each open event on its own day, with no circle. A tap opens the event. A past event does not show as overdue. Reuse the row of a decision (`decision-row.tsx`), in `localView` and in `GET /api/todos`. The older `/today` screen draws an event with a circle: fix it too, or delete the screen if nothing opens it. Update the Event line in `starter/.schema/types.yaml` | Small  | none              |
| P30  | **One word for one meaning.** Change the texts in `app/src/content/` in the 9 steps of [words-spec.md](../design/words-spec.md). The owner said yes to every word, 2026-12-26. Step 1 (the word list) is done. Branch `claude/words` holds the rest                                                                                                                                                                             | Medium | none              |
| P22  | Move a note: a "Move" row in the note options menu (after Add note). No route moves a whole note today, so it needs an engine route and a mock of where a note can go                                                                                                                                                                                                                                                           | Medium | owner choice D    |
