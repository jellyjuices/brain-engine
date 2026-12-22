# Track U: Screens left

**Intent:** each tab does what its intent doc says. See the areas table in the [README](../intent/README.md).

**Done when:**

- Each area in the README has a screen that meets its intent doc.
- No route points at an old screen, and the old screens are gone.
- A draft typed on a device survives a closed app and a lost signal.

| #   | Step                                                                                                                                                                                                                                                                         | Size   | Needs                  |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---------------------- |
| U1  | Page, decision page, Connections                                                                                                                                                                                                                                             | Large  | none                   |
| U2  | Brain tab, Settings                                                                                                                                                                                                                                                          | Small  | `design-mock` first    |
| U3  | Saved own views and the Edit view sheet                                                                                                                                                                                                                                      | Medium | an API for saved views |
| U5  | Delete old screens: `today`, `report`. `inbox` stays: it is the live Inbox                                                                                                                                                                                                   | Small  | U1, U2                 |
| U7  | **One editor for all.** Build the editor approach the owner picks from [editor-audit.md](../design/editor-audit.md) and the stories in Mocks / Editor pages (E1 one editor page, E2 one edit sheet, E3 edit in place). Split into steps after the pick                       | Large  | owner task I           |
| U6a | **Goals redesign, mocks.** New stories for the whole experience in [goals.md](../intent/goals.md): the goals list, the goal page, a hit, the ties, pause and archive, the history. Delete the Mocks / Targets stories and `docs/design/target-vs-todo.md` in the same change | Large  | `design-mock`          |
| U6b | **Goals redesign, note format.** One way to save the kinds of line, the ties and the pause date. Goals that exist today still work. The owner picks                                                                                                                          | Medium | U6a                    |
| U6c | "Add to-do" on a goal, and the to-dos step of the Goal builder, save a new line as a to-do. Today both save it as a target                                                                                                                                                   | Small  | none                   |
| U6d | **Goals redesign, engine.** The new lines, ties, order and states. A paused goal is active again on its date. Remove the percent and the subgoal rules. Split before you brief it                                                                                            | Large  | U6b                    |
| U6e | **Goals redesign, app.** Build the approved mocks. Find why a tie to a person can show under To-dos. Split before you brief it                                                                                                                                               | Large  | U6a, U6d               |
