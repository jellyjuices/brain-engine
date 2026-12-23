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

**Limits:** a hard swap, with no support for the old form (owner said, 2026-12-22). Each step still passes the gates: add the new part first, remove the old part in GO18. The track goes into `main` in one merge. The app needs GO10 on the brain before it runs there.

**Now:** every new part (GO1 to GO17) is on `staging`. GO18 is with a builder. No one has looked at the screens in the real app yet.

| #    | Step                                                                                                                                                                                                                                 | Size   | Needs        |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ | ------------ |
| GO18 | **Old goal parts go.** Percent, subgoals, `parent`, the "later" state, the Goal builder, the subgoal parts, the `/goal-todos` page, unused words, the Mocks / Targets and Mocks / Goals stories, and `docs/design/target-vs-todo.md` | Medium | GO10 to GO17 |

**Before the owner deploys:** owner task Q.
