# Track S: Sorting

**Intent:** sorting happens for the owner, and they can see and fix it. See [helpers.md](../../intent/helpers.md).

**Done when:**

- No add files itself, however sure the guess. It files only when the owner taps a suggested subject.
- An add with no tap waits in Inbox. Its row shows when it has a guess. A tap on the row opens the sort sheet with the guess first, and a tap on the guess files it.
- The owner can clear all of Inbox in one go, row after row, with no trip back to the list between rows.
- A filed line can be moved to another subject from the app. The move is logged and can be undone.
- After the owner moves a line, the next add with the same words goes to the new subject.
- A hand-run check on the real brain gives a hit rate, and the number is written here.

**Limits:** no AI needed to sort. A sort writes one log entry. An unsure filing carries `· check`.

**Now:** core in `engine/shared/sort/`. Every device add waits in Inbox (`hold`). Move is on the to-do sheet through `POST /api/move-line`, and a move teaches the sorter (`.sort-learned`). A near guess sums each subject's 3 best hits. `POST /api/sort` with `more: true` adds bits to a journal sorted before.

| # | Step | Size | Needs |
| --- | --- | --- | --- |
| S5 | Hit-rate check on the real brain | Small | owner runs it |
| S6 | Meaning search on a device, once `embedQuery` is real | Medium | none |
| S7 | Shared core: raise `MIN_NAME` in `engine/shared/sort/names.ts` from 2 to 3, to match the app chips | Small | owner yes |
| S14 | `POST /api/add` with `kind` fact and `people` files the line but drops the link: the check then says the subject "mentions Baptiste, not linked". Write the `with` link on the line, as a sort bit does | Small | none |
| S15 | Deleting a journal leaves the lines filed from it with a dead `from` link, and the check reports a broken link on each. On delete, drop the `from` part of those lines (or keep the link pointing at `.archive/`), in the same undo | Small | none |
| S16 | No route deletes a filed fact or feeling line. `POST /api/drop` takes only to-dos. Add one that removes a line by path and line, logged and undoable | Small | none |
