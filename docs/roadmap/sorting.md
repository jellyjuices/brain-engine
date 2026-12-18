# Track S: Sorting

**Intent:** sorting happens for the owner, and they can see and fix it. See [helpers.md](../intent/helpers.md).

**Done when:**

- No add files itself, however sure the guess. It files only when the owner taps a suggested subject, or when it already has a date and a reference (owner said, 2026-12-15).
- In Sort, a row with a date skips When, and a row with a reference skips About what.
- An add with no tap waits in Inbox. Its row shows when it has a guess. A tap on the row opens the sort sheet with the guess first, and a tap on the guess files it.
- The owner can clear all of Inbox in one go, row after row, with no trip back to the list between rows.
- A filed line can be moved to another subject from the app. The move is logged and can be undone.
- After the owner moves a line, the next add with the same words goes to the new subject.
- A hand-run check on the real brain gives a hit rate, and the number is written here.

**Limits:** no AI needed to sort. A sort writes one log entry. An unsure filing carries `· check`.

**Now:** core in `engine/shared/sort/`. Every device add waits in Inbox (`hold`), except an add with a date and a reference, which files at once (`hasWhenAndRef` in `capture/pull.ts`). Move is on the to-do sheet through `POST /api/move-line`, and a move teaches the sorter (`.sort-learned`). A near guess sums each subject's 3 best hits. `POST /api/sort` with `more: true` adds bits to a journal sorted before. The helper's Sort files a proposed new subject into an existing one when names, kin words (mother, dad) or search find exactly one (`engine/src/helper/reuse.ts`). The helper's Sort (intake answers and inbox files) also looks up goals in search: the goals the text finds come first in its goals list, with their open targets, so a to-do can go toward an existing goal. A to-do a goal target or the subject has already is left out, and one open in another note is marked as a repeat. A goal idea with an existing goal's name is left out (`engine/src/helper/goal-lookup.ts`, `repeats.ts`). Goals and their targets were already in Find.

| #   | Step                                                                                                                                                                                        | Size   | Needs        |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------------ |
| S5  | Hit-rate check on the real brain                                                                                                                                                            | Small  | owner task F |
| S6b | **A full add is a to-do**: an add with an inline date (`2026-12-20 Call @Alex`) and no kind files as a dated to-do, not a note line. Fix in `whenOfItem` or `saveItem` in `capture/pull.ts` | Small  | none         |
| S7  | **Sort skips known steps**: the inbox sheet and the Sort run skip When for a row with a date and About what for a row with a reference                                                      | Medium | E22 (queued) |
