# Track U: Screens left

**Intent:** each tab does what its intent doc says. See the areas table in the [README](../intent/README.md). Goals have their own track: [GO](goals.md).

**Done when:**

- Each area in the README has a screen that meets its intent doc.
- No route points at an old screen, and the old screens are gone.
- A draft typed on a device survives a closed app and a lost signal.

**Mocks.** The owner approved all three with small fixes on 2026-12-26. A mock is the spec for the look and the texts.

- B1, the Brain tab: "Approved/Brain tab" in Storybook, `app/src/mocks/brain-tab.stories.tsx`. The rest is in "Brain tab" below.
- E1 and E2, the editor: "Approved/Editor pages" in Storybook, `app/src/mocks/editor.stories.tsx`. The rest is in [one-editor-spec.md](../design/one-editor-spec.md), "Left to build". The edit sheet and the edit page for subjects and journals are built (U7f, U7d).
- C1, Settings: "Approved/Settings" in Storybook, `app/src/mocks/settings-page.stories.tsx`. The rest is in [settings-spec.md](../design/settings-spec.md). Built so far: the Privacy page, Intake summarization, Linked agent and the Devices row.

| #   | Step                                                                                                                                                                              | Size   | Needs                  |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---------------------- |
| U1  | Page, decision page, Connections                                                                                                                                                  | Large  | none                   |
| U2k | **A locked note in the app** (C1). Lists, Search and the lock on the note page                                                                                                    | Medium | none                   |
| U2l | **Sensitive words pages** (C1)                                                                                                                                                    | Small  | U2k, U2n               |
| U2n | **Claude Code in the notes folder** obeys AI off and locked notes, with a hook                                                                                                    | Small  | none                   |
| U3  | Saved own views and the Edit view sheet                                                                                                                                           | Medium | an API for saved views |
| U5  | Delete the old screen `report`. Settle first: [reports.md](../intent/reports.md) keeps reports in the Brain tab. `inbox` stays: it is the live Inbox                              | Small  | U1                     |
| U7g | **Goals on the edit page** (E1). A tap on a target or a to-do edits it                                                                                                            | Medium | none                   |
| U7h | **New journal entry on the edit page.** It replaces `screens/journal/`                                                                                                            | Small  | none                   |
| U7i | **Text under a to-do** (E2). No file format holds it today                                                                                                                        | Medium | owner choice E         |
| U7j | **Take a link away.** The edit sheet and the edit page can change "Linked to" but not clear it. The engine takes `related: ""`                                                    | Small  | none                   |
| U2q | **Locked note leftovers.** A `[[title]]` link to a locked note whose file went outside the engine stays whole for AI. Lines of a locked note still show in Wins and the Timelines | Small  | U2k                    |

## Brain tab (B1)

- **Offline and error pages** are built in `EmptyState` and `NotesEmptyState` (`components/empty-state/`), with the drawing and "Try again". Use them on each new screen.
- **Built:** the order and the Decisions folder (U2b, with an optional `decided` date on a decision), wins with no goal (`POST /api/wins`) and the Wins page (U2d). A decision with status `dropped` shows in no list.
