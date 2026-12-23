# Track GO: Goals

**Intent:** a goal keeps the owner's why in view, remembers what they hit, and holds related work under one purpose. Intent: [goals.md](../intent/goals.md). Spec: [goals-spec.md](../design/goals-spec.md).

**Done when:**

- No screen and no API answer shows a percent, a progress bar or a subgoal for a goal.
- A target can have any number of rows. A ticked row shows a toast in the colours of the goal, with Undo, and it is in History.
- A goal paused until a date is active on that date, with no tap and no job.
- "Blocked by" set on one goal shows as "Blocking" on the other.
- The goals page and the goal page match the mock G1.
- A to-do of a goal has the same swipes and menu as every other to-do.
- A new to-do and a journal entry can both suggest an active goal.
- `brain migrate goals` changes each old goal, loses no line, and changes nothing on a second run.

**Limits:** a hard swap, with no support for the old form (owner said, 2026-12-22). The track goes into `main` in one merge. `brain migrate goals --write` must run on the brain before the app runs there: until then, an old goal with the status `later` shows as active.

**Now:** GO1 to GO18 are on `staging`. The owner has not seen the screens in the real app yet.

| #    | Step                                                                                                                                                                | Size   | Needs |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ----- |
| GO19 | **Offline goal changes.** Fixes from a review: a change made offline shows on every goals page, a tick is never refused after it, and a small sheet keeps its words | Medium | none  |

**Before the owner deploys:** owner task Q.
