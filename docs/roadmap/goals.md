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

**Now:** the screen spec, the mock branch, targets with rows, ties, states and history (GO1 to GO7, GO9) are on `staging`. GO8, GO10, GO12, GO13, GO16 and GO17 are with builders.

| #    | Step                                                                                                                                                                                                                   | Size   | Needs           |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | --------------- |
| GO8  | **Goals list.** The default order, active and stopped goals apart, and the next to-do for each active goal                                                                                                             | Medium | GO4, GO7        |
| GO10 | **Migrate old goals.** `brain migrate goals`, by the table in the spec. Test it on a temp brain with subgoals, a "later" goal and done targets                                                                         | Medium | GO4, GO6, GO7   |
| GO11 | **Goals page.** Next to-do for each goal, your goals, change order, and the page of stopped goals. "Add goal" is one field and replaces the Goal builder. The goal ideas banner stays                                  | Medium | GO1, GO2, GO8   |
| GO12 | **Goal page, Now tab.** The why, the tabs, the next to-do, the targets with their rows, and more to-dos. To-dos use `TodoRefRow`                                                                                       | Medium | GO1 to GO3, GO5 |
| GO13 | **Target form.** A name and any number of rows, with "Add a row" and an X on each row. For a new target and for a change                                                                                               | Small  | GO5, GO12       |
| GO14 | **Linked and History tabs.** Ties, people with their note, projects, decisions, notes. Find out if a person can show under To-dos today, and add a test for it                                                         | Medium | GO6, GO9, GO12  |
| GO15 | **Goal options menu.** Why, name, life areas, target, date, link, done, pause, archive, delete. Name and life areas are not in the mock: use the field sheets of today. The pencil that opens the whole note goes away | Medium | GO6, GO7, GO12  |
| GO16 | **Suggest a goal for a to-do.** The add panel guesses goals next to subjects and tags, with the same guess code. No mock (owner said, 2026-12-22)                                                                      | Medium | GO7             |
| GO17 | **Journal finds goals.** The helper reads active goals with their open targets and rows (`goalsFor`), and the check screen shows the goal on each to-do that has one                                                   | Medium | GO4, GO7        |
| GO18 | **Old goal parts go.** Percent, subgoals, `parent`, the "later" state, the Goal builder, the subgoal parts, unused words, the Mocks / Targets and Mocks / Goals stories, and `docs/design/target-vs-todo.md`           | Medium | GO10 to GO17    |

**Before the owner deploys:** owner task Q.
