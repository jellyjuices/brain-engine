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
| U2a | **Offline and error states.** The Offline sign in place of Ask, and the loading, offline and error pages of B1                                              | Small  | none                   |
| U2b | **Order and Decisions.** The two lists of B1, with a Decisions folder                                                                                       | Small  | none                   |
| U2c | **Keep a win with no goal.** No file or route holds one today. Engine only                                                                                  | Small  | none                   |
| U2d | **Wins page.** The Wins row, its page and "Add a win" of B1                                                                                                 | Small  | U2b, U2c               |
| U2e | **Settings pages** (C1). The groups, "Needs you", Home server and App settings                                                                              | Medium | U2f                    |
| U2f | **Storage and restart.** No route gives them today. Engine only                                                                                             | Small  | none                   |
| U2g | **AI on or off.** One choice that each AI part of the engine obeys. Engine only                                                                             | Medium | none                   |
| U2h | **Privacy page** (C1), with the AI row                                                                                                                      | Small  | U2e, U2g               |
| U2i | **Which notes are locked.** The private word list and one word check for the engine and the app                                                             | Medium | U2g                    |
| U2j | **No AI reads a locked note.** The helper, meaning and agents. Engine only                                                                                  | Medium | U2i                    |
| U2k | **A locked note in the app** (C1). Lists, Search and the lock on the note page                                                                              | Medium | U2i                    |
| U2l | **Sensitive words pages** (C1)                                                                                                                              | Small  | U2h, U2j, U2k, U2n     |
| U2m | **Intake summarization** (C1), with its route                                                                                                               | Small  | U2h                    |
| U2n | **Claude Code in the notes folder** obeys AI off and locked notes, with a hook                                                                              | Small  | U2i                    |
| U3  | Saved own views and the Edit view sheet                                                                                                                     | Medium | an API for saved views |
| U5  | Delete old screens: `today`, `report`. Settle first: [reports.md](../intent/reports.md) keeps reports in the Brain tab. `inbox` stays: it is the live Inbox | Small  | U1, U2d                |
| U7a | **Tags in the text.** The Tag tool puts `#tag` at the cursor of the note editor. Today it makes a chip                                                      | Small  | none                   |
| U7b | **Room for the keyboard.** The tool bar stays on the keyboard, and the last line stays clear of it                                                          | Small  | none                   |
| U7c | **Date and "Linked to" on a note.** No route changes them today. Engine only                                                                                | Medium | none                   |
| U7d | **Edit page for subjects and journals** (E1), with Recording and Transcript                                                                                 | Medium | U7a, U7b, U7c          |
| U7e | **One save for a to-do.** Text, date, priority and home note change in one write with one Undo. Engine only                                                 | Medium | none                   |
| U7f | **Edit sheet for a to-do and a note** (E2)                                                                                                                  | Medium | U7a, U7b, U7c, U7e     |
| U7g | **Goals on the edit page** (E1). A tap on a target or a to-do edits it                                                                                      | Medium | U7d, U7f               |
| U7h | **New journal entry on the edit page.** It replaces `screens/journal/`                                                                                      | Small  | U7d                    |
| U7i | **Text under a to-do** (E2). No file format holds it today                                                                                                  | Medium | U7f, owner choice E    |

## Brain tab (B1)

- **U2a.** `AskButton` reads `useSyncState().offline` itself, so Search shows the Offline sign too. The pages go in `components/empty-state/notes-empty-state.tsx`, so each screen that uses that part shows them, with `OfflineIllustration` or `ErrorIllustration` (owner, 2026-12-26). The state comes from `lib/sync/notes-state.ts`. Each offline and error page in the app has the button "Try again" (`copy.states.tryAgain`) with the round arrow (`ArrowClockwiseIcon`). Add both to `EmptyState`, so Goals, Reports, Intake and a missing note get them too. A retry calls `syncNow({ full: true })`, and a second failure shows the second text. "Add a to-do" uses the offline queue (`saveFlow`). The `SyncStatus` line leaves the Brain tab only. Words go to `app/src/content/states.ts`.
  Done when: tests find the sign and no Ask button offline on Brain and Search, a to-do added with no notes loaded is in the queue, the second error text shows after a failed retry, and each screen that uses `EmptyState` for offline or an error shows its drawing and "Try again".
- **U2b.** Change `FOLDERS` (`screens/brain/folders.ts`) and `copy.notes.folders`. The app's copy of the notes already holds `decisions/`, with `status` and `decide_by`. A tap opens the note page until U1 builds the decision page. The mock shows the day of a decision, but no field holds it. Add an optional date `decided` to `starter/.templates/decision.md` and check it in `engine/src/core/schema-kinds.ts`. U1 writes it when the owner decides. With no `decided`, the row shows no day.
  Done when: tests find the order of the mock, the count of open decisions, and a decided row with and without a day.
- **U2c.** A win is a line that the owner adds, never a done to-do. It goes under `# Wins` in `areas/general.md` as `- YYYY-MM-DD · text`, the format of a win on a goal (`engine/shared/todos/goal-targets.ts`). A new route `POST /api/wins` takes `{ text, date?, client_id }`, is logged and has Undo. It is `HIDDEN` from agents.
  Done when: engine tests cover an add, a second send of the same `client_id`, Undo, and an empty text (400).
- **U2d.** The app reads the wins of General and of each goal from its own copy, newest first. An add uses the offline queue. Keep the B1 mock: T1 imports it, and P28i deletes both.
  Done when: tests find the wins of both homes in one list, and an offline add shows at once and sends later.
