# Track U: Screens left

**Intent:** each tab does what its intent doc says. See the areas table in the [README](../intent/README.md).

**Done when:**

- Each area in the README has a screen that meets its intent doc.
- No route points at an old screen, and the old screens are gone.
- A draft typed on a device survives a closed app and a lost signal.

| #   | Step                                                                                                                                                                                                                                                                                   | Size   | Needs                                    |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---------------------------------------- |
| U1  | Page, decision page, Connections                                                                                                                                                                                                                                                       | Large  | none                                     |
| U2  | Brain tab, Settings                                                                                                                                                                                                                                                                    | Small  | `design-mock` first                      |
| U3  | Saved own views and the Edit view sheet                                                                                                                                                                                                                                                | Medium | an API for saved views                   |
| U5  | Delete old screens: `today`, `report`. `inbox` stays: it is the live Inbox                                                                                                                                                                                                             | Small  | U1, U2                                   |
| U7  | **Editor pages, three ways.** An agent lists every editor page variant there is today (see [one-editor-spec.md](../design/one-editor-spec.md)), then as a UX expert writes why each one is a poor experience, and shows 3 different approaches as mock stories. Sent 2026-12-18 (Opus) | Medium | none; the owner picks one of the 3 after |
| U8  | **Target or to-do, made clear.** A research agent writes how a goal's target and a to-do differ today in the data, the screens and the words, why the two feel the same, and 2 or 3 ways to make each one clear. Sent 2026-12-18 (Opus)                                                | Small  | none; its result goes to the owner       |
| U6  | Goals rethought as a whole: what a goal holds, how it shows, and how to-dos, notes and goal ideas join it. After every other step                                                                                                                                                      | Large  | `design-mock` first                      |
