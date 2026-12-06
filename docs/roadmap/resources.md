# Track I: Resources

**Intent:** a file or a long pasted text becomes a resource. It is kept whole as a note, broken up into to-dos and notes like a journal entry, shown in Inbox and checked by the owner before anything is added. See [add.md](../intent/add.md), [helpers.md](../intent/helpers.md) aims 2, 11 and 12, and [found-check-spec.md](../design/found-check-spec.md).

**Done when:**

- + offers "Resource", not "File". No line in `app/src/content/*.ts` says "upload", and none names a resource a "file".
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

**Now:** `/file` is a wizard step with three ways (`split`, `enrich`, `intake`). `saveFile` queues `{ title, text, asks }`. `addFile` in `server-writes.ts` writes the note and queues one job per ask. Inbox shows only `enrich` groups of a resource (`foundRows` in `found-rows.ts`). A `split` group shows only on the resource page (`FileSplitRow`).

| # | Step | Size | Needs |
| --- | --- | --- | --- |
| I1 | Move `titleFrom` from `engine/src/capture/journal.ts` to `engine/shared/title/index.ts`, and import it in both places. In `addFile`, write the description "Resource added from your device: <title>". Test in `engine/test/file.test.ts` | Small | none. Run failed; fix run `i1-fix` queued |
| I2 | Words and names. Rename on screen and in code: add choice, `/file` route to `/resource`, `screens/file` to `screens/resource`, kind `file` to `resource` in `kinds.ts`, `kind-icon.tsx` and its story, copy in `content/add.ts`, `sort.ts`, `toast.ts`, `common.ts`, `sync.ts`, `found.ts`. `content/notes.ts` `folders.resources` becomes "Resources". "Choose a file" becomes "Pick from this device". `FilePicker` and the wire names stay | Medium | none |
| I3 | `design-mock`: the resource screen (two ways in), the Inbox row, the resource page states, the by-hand add. Story in `app/src/mocks/resource.stories.tsx` | Medium | owner approves |
| I4 | Paste or type. New `screens/resource/resource.tsx` as step one, with `TextArea` and an optional title. `addResourceText(text, title?)` in `flows/create-flow.ts` checks size and empty, then calls `holdFile`. The ways step follows. Test in `app/test/flows/` | Medium | I1, I2, I3 |
| I5 | Inbox row for a resource. In `found-rows.ts` add a `resource` source. A note in `resources/` whose `asks` has `split` is a row: `waits` with the helper off, `reading` or `failed` or `ready` from `splitsByNote(groups)`. Update `found-row.tsx` and `sourceLine` in `found-check.ts` ("Found in your resource “<title>”"). Test next to the journal row tests | Medium | I2 |
| I6 | Resource page states. `file-results.tsx` reads `useGroups()` for each ask. Replace `file-working.tsx` with waiting, working, failed (Try again through `retryFound`) and ready rows with the same words as Inbox. Add `stopFound` in `flows/found-flow.ts` for `POST /api/jobs/stop`. Show `enrich` groups too | Medium | I5 |
| I7 | Add by hand. A resource page action opens the add panel, and the saved to-do or note links back to the resource, as `linkBack` does in `engine/src/helper/group-file.ts`. Read `addRoute` in `engine/src/interface/routes/capture.ts` first: if it has no link-back field, add one | Medium | I3 |
| I8 | Docs: [jobs-spec.md](../design/jobs-spec.md) and [found-check-spec.md](../design/found-check-spec.md) still say "file", "file ask" and "file page". Say "resource". The intent docs already do | Small | I2 |
