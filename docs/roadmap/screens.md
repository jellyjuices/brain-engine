# Track U: Screens left

**Intent:** each tab does what its intent doc says. See the areas table in the [README](../intent/README.md). Goals have their own track: [GO](goals.md).

**Done when:**

- Each area in the README has a screen that meets its intent doc.
- No route points at an old screen, and the old screens are gone.
- A draft typed on a device survives a closed app and a lost signal.

**Mocks.** The owner approved all three with small fixes on 2026-12-26. A mock is the spec for the look and the texts.

- B1, the Brain tab: "Approved/Brain tab" in Storybook, `app/src/mocks/brain-tab.stories.tsx`. The rest is in "Brain tab" below.
- E1 and E2, the editor: "Approved/Editor pages" in Storybook, `app/src/mocks/editor.stories.tsx`. The rest is in [one-editor-spec.md](../design/one-editor-spec.md), "Left to build".
- C1, Settings: "Approved/Settings" in Storybook, `app/src/mocks/settings-page.stories.tsx`. The rest is in [settings-spec.md](../design/settings-spec.md).

| #   | Step                                                                                                                                                        | Size   | Needs                  |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---------------------- |
| U1  | Page, decision page, Connections                                                                                                                            | Large  | none                   |
| U2b | **Order and Decisions.** The two lists of B1, with a Decisions folder                                                                                       | Small  | none                   |
| U2c | **Keep a win with no goal.** No file or route holds one today. Engine only                                                                                  | Small  | none                   |
| U2d | **Wins page.** The Wins row, its page and "Add a win" of B1                                                                                                 | Small  | U2b, U2c               |
| U2e | **Settings pages** (C1). The groups, "Needs you", Home server and App settings                                                                              | Medium | none                   |
| U2o | **Restart with the owner's own service script.** `POST /api/restart` gives 409 when `BRAIN_JOB_CONTROL` runs the server, not launchd. Engine only           | Small  | none                   |
| U2h | **Privacy page** (C1), with the AI row                                                                                                                      | Small  | U2e                    |
| U2i | **Which notes are locked.** The private word list and one word check for the engine and the app                                                             | Medium | none                   |
| U2j | **No AI reads a locked note.** The helper, meaning and agents. Engine only                                                                                  | Medium | U2i                    |
| U2k | **A locked note in the app** (C1). Lists, Search and the lock on the note page                                                                              | Medium | U2i                    |
| U2l | **Sensitive words pages** (C1)                                                                                                                              | Small  | U2h, U2j, U2k, U2n     |
| U2m | **Intake summarization** (C1), with its route                                                                                                               | Small  | U2h                    |
| U2n | **Claude Code in the notes folder** obeys AI off and locked notes, with a hook                                                                              | Small  | U2i                    |
| U3  | Saved own views and the Edit view sheet                                                                                                                     | Medium | an API for saved views |
| U5  | Delete old screens: `today`, `report`. Settle first: [reports.md](../intent/reports.md) keeps reports in the Brain tab. `inbox` stays: it is the live Inbox | Small  | U1, U2d                |
| U7c | **Date and "Linked to" on a note.** No route changes them today. Engine only                                                                                | Medium | none                   |
| U7d | **Edit page for subjects and journals** (E1), with Recording and Transcript                                                                                 | Medium | U7c                    |
| U7e | **One save for a to-do.** Text, date, priority and home note change in one write with one Undo. Engine only                                                 | Medium | none                   |
| U7f | **Edit sheet for a to-do and a note** (E2)                                                                                                                  | Medium | U7c, U7e               |
| U7g | **Goals on the edit page** (E1). A tap on a target or a to-do edits it                                                                                      | Medium | U7d, U7f               |
| U7h | **New journal entry on the edit page.** It replaces `screens/journal/`                                                                                      | Small  | U7d                    |
| U7i | **Text under a to-do** (E2). No file format holds it today                                                                                                  | Medium | U7f, owner choice E    |

## Brain tab (B1)

- **Offline and error pages** are built in `EmptyState` and `NotesEmptyState` (`components/empty-state/`), with the drawing and "Try again". Use them on each new screen.
- **U2b.** Change `FOLDERS` (`screens/brain/folders.ts`) and `copy.notes.folders`. The app's copy of the notes already holds `decisions/`, with `status` and `decide_by`. A tap opens the note page until U1 builds the decision page. The mock shows the day of a decision, but no field holds it. Add an optional date `decided` to `starter/.templates/decision.md` and check it in `engine/src/core/schema-kinds.ts`. U1 writes it when the owner decides. With no `decided`, the row shows no day.
  Done when: tests find the order of the mock, the count of open decisions, and a decided row with and without a day.
- **U2c.** A win is a line that the owner adds, never a done to-do. It goes under `# Wins` in `areas/general.md` as `- YYYY-MM-DD · text`, the format of a win on a goal (`engine/shared/todos/goal-targets.ts`). A new route `POST /api/wins` takes `{ text, date?, client_id }`, is logged and has Undo. It is `HIDDEN` from agents.
  Done when: engine tests cover an add, a second send of the same `client_id`, Undo, and an empty text (400).
- **U2d.** The app reads the wins of General and of each goal from its own copy, newest first. An add uses the offline queue. Keep the B1 mock: T1 imports it, and P28i deletes both.
  Done when: tests find the wins of both homes in one list, and an offline add shows at once and sends later.
