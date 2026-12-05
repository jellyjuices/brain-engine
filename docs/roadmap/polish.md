# Track P: Polish and UX safety

**Intent:** the owner trusts the app on a low-energy day. Calm on the eyes, one way to do each thing, every add shows where it went and offers a fix. See [README](../intent/README.md) constraints 1, 2 and 8.

**Done when:**

- A to-do row matches the container it sits on, on every screen.
- The Add panel's subject chips show only a named subject or a sure guess. A half-typed word never shows a chip.
- The format buttons are ghost at rest. A button shows the pressed look while its format is on.
- Every app write (add, done, move, delete, edit) shows where it went, with Undo. Undo also works on a write still in the offline queue.
- No write loses data without a confirm or an Undo.
- Every screen has a loading, empty, error and offline state, in owner words.
- The manual list in [add-panel-behaviours.md](../design/add-panel-behaviours.md) holds after each style change.
- Deleting a note that others link to offers to remove those links too, in one Undo. No to-do or fact line is deleted by it.

**Limits:** design tokens only. Shared parts from `app/src/components/`. Owner words only.

**Now:** every "Done when" line is true in code except the owner's small-screen check. Writes go through `saveFlow` (toast names the place, Undo, offline queue).

| # | Step | Size | Needs |
| --- | --- | --- | --- |
| P5 | Visual sweep: the owner lists what looks off on a small screen, and agents fix it with `build-ui` | Small each | owner list |
| P16 | A to-do typed with a date or `@Name` in its words is saved as plain text. The app reads them for show (`inlineParts`), but the save path should write real `· due` and `· with` tokens. Find which path keeps them raw | Small | none |
| P17 | After Delete on a note page, "Note not on this device yet" may flash while the app goes back | Small | none |
| P20b | Inbox: rows sit in groups by the day they were added, newest first: Today, Yesterday, then the weekday for this week, then the date. A row does not show its own day | Small | none |
| P20c | Sort gets one more step after the subject: pick a date for the to-do | Medium | none |
| P21 | A sort into a new subject (`sortedIntoPick` with `queueSortNew`) shows a plain toast with no "View to-do", because the new note has no path until the server answers | Small | none |
| P22 | Move a note: a "Move" row in the note options menu (after Add note). No route moves a whole note today, so it needs an engine route and a mock of where a note can go | Medium | owner says what Move means for a note |
| P23 | Find links: `GET /api/references?path=` lists lines in other notes that point at a note: relation lines, link parts (`with`, `re`, `toward`, `from`) and inline links. It returns path, line and kind, with counts. Engine only, plus an MCP tool. Build on `relationsOf` (`engine/src/core/index-links.ts`) and `n.links` | Medium | none |
| P24 | Delete with links: `DELETE /api/notes/<path>` takes `links: true`. It removes the relation lines and the link parts (a to-do or fact keeps its words) and archives the note, in one `changeFiles` call so there is one Undo. Plain delete stays as today. `note-delete-write.ts` carries the flag in the queue. Covers a deleted journal's `from` links (was S15) | Medium | P23 |
| P25 | App: `app/src/flows/delete-note-flow.ts` counts the links from the local notes. If the count is above 0, the confirm offers "Delete" and "Delete and its N links". It replaces `copy.notes.deleteBody`. Works offline | Small | P24 |
