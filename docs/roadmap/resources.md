# Track I: Resources

**Intent:** a file or a long pasted text becomes a resource. It is kept whole as a note, broken up into to-dos and notes like a journal entry, shown in Inbox and checked by the owner before anything is added. See [add.md](../intent/add.md), [helpers.md](../intent/helpers.md) aims 2, 11 and 12, and [found-check-spec.md](../design/found-check-spec.md).

**Done when:**

- The add menu offers "Resource", not "File". No line in `app/src/content/*.ts` says "upload", and none names a resource a "file".
- The resource page has one box to type or paste into, the note editor's format tools and a paperclip to attach a text file.
- A pasted, typed or picked text of 60 KB or less is saved whole as `resources/<slug>.md`, type Note, tag `reference`. Its title is its first 6 words unless the owner types one.
- An empty text or one over 60 KB is refused with a toast, and nothing is saved.
- An add made offline waits and lands once. The same title and text never make a second note.
- Done adds the resource at once with "Break it up into to-dos and notes". No confirm step.
- With the helper on and break-up ticked, Inbox shows a row for the resource: reading, then "Ready to sort". A tap opens `/check/<id>`. Nothing is added until the owner taps the add button.
- A kept line links back to the resource and ends with `· by <model>`. After the add, the row leaves Inbox, the `split` ask leaves the note, and Undo brings the row back.
- With the helper off, the row says "Waits for a helper" and opens the resource. The owner can add a to-do by hand from the resource page, and the line links back.
- The resource page shows each ask as waiting, working, failed with Try again, or ready with a link to the check screen. It shows none of this with the helper off.
- A resource with two boxes ticked keeps two Inbox rows.
- The Brain tab names the `resources/` folder "Resources".

**Later:** PDFs. For now the track takes text and .md files only.

**Limits:** text only (.txt, .md), 60 KB at most. `resources/`, the `reference` tag, `asks`, the queue kind `file` and `POST /api/files` keep their names, so items queued before the change still save. Never edit `sources/`. No new dependency.

**Now:** `/resource` (`screens/resource/resource.tsx`) is one page: a live text box, format tools, a paperclip and Done. Done calls `addResourceText` (`flows/create-flow.ts`), which checks size and empty and queues `{ title, text, asks: ["split"] }`. `addFile` in `server-writes.ts` writes the note and queues one job per ask. Inbox and the menu bar show `split` and `enrich` rows of a resource (`toSort` in `engine/shared/inbox`). The resource page shows one row per ask with the Inbox words and a Stop button (`file-ask-row.tsx`, `askRow` in `lib/notes/ask-state.ts`).

| #   | Step                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Size   | Needs |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ----- |
| I7b | **Add by hand.** A resource page action opens the add panel with `from`, as `app/src/mocks/resource-mock-page.tsx` showed (deleted 2026-12-14, in git at `0b9b6a85`). An add made offline goes through the relay, so the Worker inbox and `brain pull` carry `from` too (a new `from_path` column). The app's queue sends `from` (`i7b3`, landed). `i7b1`, `i7b2` and `i7b4` are on `jelly/staging`. To send: `i7b4-fix-test-waits` (two tests sleep) | Medium | none  |
| I8  | **Resource header.** As Mocks/Resource A2 shows (owner feedback 2026-12-11): Done moves from the bottom to the top right of the `PageHeader` in `screens/resource/resource.tsx`, and the Untitled title field is one display size under the header title                                                                                                                                                                                              | Small  | none  |
