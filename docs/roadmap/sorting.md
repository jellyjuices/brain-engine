# Track S: Sorting

**Intent:** sorting happens for the owner, and they can see and fix it. See [helpers.md](../intent/helpers.md).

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
| S5 | Hit-rate check on the real brain | Small | owner task F |
| S7 | Shared core: raise `MIN_NAME` in `engine/shared/sort/names.ts` from 2 to 3, to match the app chips | Small | owner choice H |
| S8 | App: Delete on a filed fact or feeling line. `POST /api/delete-line` is live and the app does not call it. Add the queued write and the row action, with the Undo toast, the way Move does on the to-do sheet | Small | none |
