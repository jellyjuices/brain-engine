# Spec: the wide screen

On a wide screen, a list and the thing that is open show side by side. The mock T1 is the spec for the look and the texts: `app/src/mocks/desktop.stories.tsx`, deleted on 2026-12-29 (git keeps it at `52070e08`). The owner approved it with small fixes on 2026-12-26. P28e to P28i are built. The note property list is P28j in [polish.md](../roadmap/polish.md). A small screen changes nothing.

## Rules for each page

- **Widths** (`desktop-layout.ts`): the two parts show from 70rem, and the wide sizes from 100rem. The shell shows its rail from 48rem, as today. From 48rem to 70rem one part shows at a time: the list, or the open thing with a back button.
- **The address holds what is open**, so back, reload and a shared link work:

  | Page   | Address                           |
  | ------ | --------------------------------- |
  | To-dos | `/todos?open=<ref>`               |
  | Inbox  | `/inbox?open=<path>`              |
  | Search | `/find?q=<words>&open=<path>`     |
  | Goals  | `/goals/<path>`, `/goals/stopped` |
  | Brain  | `/brain/<folder>`, `/note/<path>` |

- **Back.** In two parts, the first pick adds a history entry, and each later pick replaces it. So one back shows the page with no pick, and the next back leaves the page.
- **With no pick,** the first row is open, but the focus stays in the list.
- **When the open row goes** (done, moved, deleted), the row that takes its place opens. The focus stays in the part where it was.
- **With no rows,** the list fills the page and the second part does not show.
- **`ScreenHost` builds a page again when its key changes, and the key holds each parameter.** Leave `open` out of `screenKey` in `shell/screen-host.tsx`. If not, a pick clears the list, its scroll place and its view.
- **Cmd, Ctrl or Shift and a click** open a new tab or window, as a link does. This works from 70rem, where a row is a link.
- Loading, offline and error show in the list, with `NotesEmptyState`. The second part does not show then.
- The shared part is `DesktopSplit` in `app/src/shell/split/`, with `useOpenItem`, `useKeptFocus` and `useDesktopLayout`. Each screen keeps its folder in `app/src/screens/` and gives a list and an item to it.

## To-dos (step P28d)

- This step makes the shared split part and uses it on To-dos.
- The open to-do shows the card of its home note. Done, date, priority, tags, move and delete go through `tickTodo` and `openTodo(ref, step)` in `lib/flows/todos/todo-flow.ts`, with Undo and the offline queue as today.
- The date, "Linked to" and priority of the to-do use `PropertyList` (`components/property-list/`), the properties part of E1 and E2. U7d uses it too.
- One more tap opens the note of the to-do. An open decision shows its note, because it has no line to change. An event does the same when P29 is built.
- The ref is `path::text`, so an edit of the text changes it. Put the new ref in the address after the edit.
- Done when: tests cover a pick, back after two picks, done on the open to-do, an edit of its text, no rows, and a small screen, where a tap still opens the note. A keyboard test goes through the list and ticks two to-dos with no lost focus.

## Inbox (step P28e)

- The open row shows the sort steps of today in the page (`SortRunBody` with `page`). With `page` set, a sure guess never files itself. The owner always taps.
- The mock shows only the owner's own adds. The rows that the helper found (`FoundRow`) stay in the list and open as today.
- `useInbox` gives the rows, and `lib/flows/inbox/inbox-flow.ts` files, moves and deletes them.
- Done when: a test opens a row with a sure guess, waits, and finds it still in Inbox. Tests cover a row that is filed, the next row that opens, the last row, and a found row.

## Goals (step P28f)

- With no goal picked, the second part shows the next to-do of each goal (`NextTodos ownPage`). Goals come from `GET /api/goals`, not from the app's copy. Offline shows the last answer, as today.
- The order of the goals still changes by drag (`onReorder`).
- Done when: tests cover a pick, the stopped goals, a goal that is archived while it is open, and no goals.

## Brain and notes (step P28g)

- The folders, Decisions and Wins are those of the B1 steps (U2b, U2d). The second part shows the folder, then the note.
- An edit in the second part uses the E1 page and the E2 sheet (U7d, U7f). A pick of another note while the editor is open saves first, as Done does. If the save cannot finish, the draft stays, as today.
- A note that is in no folder of the Brain tab opens on the full page.
- Done when: tests cover folder to note, a link inside the note, a change of note with text not saved, and a deleted note.

## Search (step P28h)

- The first result is open while the owner types. A question shows its answer in the second part (`FindAnswer`, `GET /api/ask`), and a tag search opens nothing by itself.
- A search is remembered on a pick and on Enter only (`rememberSearch`).
- Done when: tests cover words, a question, a tag, no result, a pick and back.

## Settings (step P28i)

- The groups and their pages show side by side. The pages are those of C1, so this step waits for U2e. A page that is built later, such as Privacy, uses the same part.
- Done when: a test opens a group and its subpage and goes back. The owner looks at each page on a wide screen. Then delete the mocks T1, B1, E1 and E2. T1 imports the files of the other three, so they go together. Keep each file that another mock imports.
