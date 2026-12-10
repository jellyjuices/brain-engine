# Track I: Resources

**Intent:** a file or a long pasted text becomes a resource. It is kept whole as a note, broken up into to-dos and notes like a journal entry, shown in Inbox and checked by the owner before anything is added. See [add.md](../intent/add.md), [helpers.md](../intent/helpers.md) aims 2, 11 and 12, and [found-check-spec.md](../design/found-check-spec.md).

**Done when:**

- The add menu offers "Resource", not "File". No line in `app/src/content/*.ts` says "upload", and none names a resource a "file".
- A resource screen offers two ways in: pick a text file from this device, or paste or type into one box.
- A pasted, typed or picked text of 60 KB or less is saved whole as `resources/<slug>.md`, type Note, tag `reference`. Its title is its first 6 words unless the owner types one.
- An empty text or one over 60 KB is refused with a toast, and nothing is saved.
- An add made offline waits and lands once. The same title and text never make a second note.
- The owner ticks what to do with a resource. "Break it up into to-dos and notes" starts ticked. With none ticked it is only kept, and shows no Inbox row.
- With the helper on and break-up ticked, Inbox shows a row for the resource: reading, then "Ready to sort". A tap opens `/check/<id>`. Nothing is added until the owner taps the add button.
- A kept line links back to the resource and ends with `· by <model>`. After the add, the row leaves Inbox, the `split` ask leaves the note, and Undo brings the row back.
- With the helper off, the row says "Waits for a helper" and opens the resource. The owner can add a to-do by hand from the resource page, and the line links back.
- The resource page shows each ask as waiting, working, failed with Try again, or ready with a link to the check screen. It shows none of this with the helper off.
- A resource with two boxes ticked keeps two Inbox rows.
- The Brain tab names the `resources/` folder "Resources".

**Later:** PDFs. For now the track takes text and .md files only.

**Limits:** text only (.txt, .md), 60 KB at most. `resources/`, the `reference` tag, `asks`, the queue kind `file` and `POST /api/files` keep their names, so items queued before the change still save. Never edit `sources/`. No new dependency.

**Now:** `/resource` (`screens/resource/resource.tsx`) is a wizard step with three ways (`split`, `enrich`, `intake`). `saveFile` queues `{ title, text, asks }`. `addFile` in `server-writes.ts` writes the note and queues one job per ask. Inbox and the menu bar show `split` and `enrich` rows of a resource (`toSort` in `engine/shared/inbox`). The resource page shows one row per ask with the Inbox words and a Stop button (`file-ask-row.tsx`, `askRow` in `lib/notes/ask-state.ts`).

| #   | Step                                                                                                                                                                                                                                                                                                                                                       | Size   | Needs        |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------------ |
| I3  | `design-mock`: only the add screen is open (Mocks/Resource A2 in `app/src/mocks/resource.stories.tsx`). The Inbox row (B2) and the ready page (C4) are approved 2026-12-10 and already live in `found-row.tsx` and `file-ask-row.tsx`, with tests. Rework A2 as one text box and a Done button, no progress bar, a grey Untitled label under the main line | Medium | owner task O |
| I4  | Paste or type. A new step one before the ways step in `screens/resource/`, with `TextArea` and an optional title. `addResourceText(text, title?)` in `flows/create-flow.ts` checks size and empty, then calls `holdFile`. The ways step follows. Test in `app/test/flows/`                                                                                 | Medium | I3           |
| I7  | Add by hand. A resource page action opens the add panel, and the saved to-do or note links back to the resource, as `linkBack` does in `engine/src/helper/group-file.ts`. Read `addRoute` in `engine/src/interface/routes/capture.ts` first: if it has no link-back field, add one                                                                         | Medium | I3           |
