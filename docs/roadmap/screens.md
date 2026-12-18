# Track U: Screens left

**Intent:** each tab does what its intent doc says. See the areas table in the [README](../intent/README.md).

**Done when:**

- Each area in the README has a screen that meets its intent doc.
- No route points at an old screen, and the old screens are gone.
- A draft typed on a device survives a closed app and a lost signal.

| #   | Step                                                                                                                                                                                                                                                   | Size   | Needs                  |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ | ---------------------- |
| U1  | Page, decision page, Connections                                                                                                                                                                                                                       | Large  | none                   |
| U2  | Brain tab, Settings                                                                                                                                                                                                                                    | Small  | `design-mock` first    |
| U3  | Saved own views and the Edit view sheet                                                                                                                                                                                                                | Medium | an API for saved views |
| U5  | Delete old screens: `today`, `report`. `inbox` stays: it is the live Inbox                                                                                                                                                                             | Small  | U1, U2                 |
| U7  | **One editor for all.** Build the editor approach the owner picks from [editor-audit.md](../design/editor-audit.md) and the stories in Mocks / Editor pages (E1 one editor page, E2 one edit sheet, E3 edit in place). Split into steps after the pick | Large  | owner task I           |
| U8  | **Target or to-do, made clear.** Build the way the owner picks from [target-vs-todo.md](../design/target-vs-todo.md). Pick 1 needs a `design-mock` round first                                                                                         | Medium | owner task L           |
| U6  | Goals rethought as a whole: what a goal holds, how it shows, and how to-dos, notes and goal ideas join it. After every other step                                                                                                                      | Large  | `design-mock` first    |
