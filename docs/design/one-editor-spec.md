# Spec: one editor

The note page editor and the Add panel boxes draw from the same shared parts (`components/live-input/`, `AddInput`, `AddToolbar`). Each box keeps only the differences its job needs. Intent: [add.md](../intent/add.md). Add panel behaviours: [add-panel-behaviours.md](add-panel-behaviours.md).

The note page editor is the body of a person or subject page, edited in place (`screens/note/note-edit.tsx`, opened by `note-read.tsx`). The Add panel boxes are the to-do, journal and Note boxes (`components/add-panel/`, `components/add-input/`).

## Rules

- One set of tools in one order: Bold, Italic, List, Tag, Date, Mention. A box's own tool goes last: Full screen in the journal and Note boxes, To-do on the note page.
- One live box. Marks show while the owner types in every box. The file keeps plain markdown.
- The note page keeps its own look: each tool shows its icon and its label, on the page background.
- One page. A tap on the body text opens the editor in the same place. While it is open, the page shows the title, the properties, the recording and the text. The facts, goals and card show again after Done. A tap on a link or a row does its own job. `?edit=1` opens the page with the editor open.
- The title is text you type into on every page except an Inbox add and a person with a full name. Enter saves the new title in the file. The file name stays.
- Save while you type. After a 3 second pause the edit goes to the home server, with no toast. Done (top right), the back arrow, Cmd+Enter and a second Escape send the rest and close the editor. There is no Save button.
- The header says the save state: Edit, Saving… while the owner types, Saved on this device once the draft is kept, then Saved once the home server has it.
- One Undo per edit. On close, one toast names the page and offers Undo. Undo puts back the text from before the editor opened, however many sends it took.
- File names: `POST /api/file-names` (agent tool `fix_file_names`) gives each note the file name of its title and fixes every link. It is a dry run unless `write` is true. Run it in a clean-up.
- A name on the note page is still a link in the file. The box shows it as `@Maya Chen` in colour, as the Add boxes show a name.
- Typing stays smooth in a note of a few thousand words.

## Left to build

The mocks E1 and E2 are the spec for the look and the texts: `app/src/mocks/editor.stories.tsx`, deleted on 2026-12-29 (git keeps it at `52070e08`). The owner approved them with small fixes on 2026-12-26. The steps are in [track U](../roadmap/screens.md). The variants that they replace are in [editor-audit.md](editor-audit.md).

People, other subjects, journals and goals edit on the page (E1). It saves while the owner types, by the rules above. To-dos and notes edit in the sheet (E2). It saves with the checkmark, and also when the owner leaves it. Only the X asks (`leaveUnsaved`), and only after a change. The Add panel, the Resource page and the subject builder stay as they are.

### "Linked to"

| Thing                  | What it shows                                                                    | What a pick changes                                       |
| ---------------------- | -------------------------------------------------------------------------------- | --------------------------------------------------------- |
| To-do                  | The note it sits in. If that is General and the to-do points to a goal, the goal | A goal sets `toward`. Any other note moves the line there |
| Subject, journal, note | The first line under `# Related`                                                 | It replaces that line. The other lines stay               |
| Goal                   | Its life areas                                                                   | The areas step of today. A goal can have more than one    |

With no link, the property says "No links" (`copy.goals.noLinks`).

### Tags in the text (step U7a)

- `screens/note/note-editor.tsx` turns on `inlineTags` in `use-live-text.ts`, and a picked tag returns `#tag`. `pickLink` returns nothing for a tag today, and the editor shows a chip in its place. The Resource page and the Add panel stay as they are.
- A tag that is only in the frontmatter shows as the last line of the text. The save writes it into the text and takes it out of the frontmatter. This occurs only in a note that the owner edits. The tag `intake` on a note in Me is for the engine: never show it, and keep it.
- The tags on the page that is not in edit (`note-tags.tsx`) and the Tags row in the menus stay as they are.
- Done when: tests cover a pick at the cursor, a note with a frontmatter tag before and after a save, a note opened and closed with no change (the file stays the same), and a note in Me.

### Room for the keyboard (step U7b)

- Move `use-caret-above-bar.ts` from the mocks to `components/live-input/`. The note editor uses it.
- Fix these parts, which cut off the text or the bar today: `.pageInput` in `add-input.module.css` shrinks under a tall card. `sheet.module.css` keeps the safe-area space at the bottom while the keyboard is open. `40dvh` in `mention-suggestions.module.css` does not shrink on iOS: use `--vvh`.
- In a sheet, the tool bar is the last part and has no space under it. The mock does this with `.bar` in `editor-mock.module.css`.
- Done when: a CSS test finds the fixes. The owner opens a long note on a phone with its real keyboard, types on the last line, opens the @ list, and sees the bar and the line each time. No one has tried the mock with a real keyboard.

### Date and "Linked to" on a note (step U7c, engine only)

- `PUT /api/notes/` takes title, text, tags and status today. Add `date` (Journal only, today or earlier) and `related` (a note path, or empty to take the line away). `related` replaces the first line under `# Related` and keeps the role text of the other lines. `POST /api/relations` only adds a line, so it cannot do this.
- The file name of a journal stays when its date changes.
- `POST /api/goal-fields` also returns the new `hash`, so the page can save again with no read between two saves.
- One edit is one Undo, with the text and both properties in it. A `base` that does not match gives 409, as today.
- Done when: engine tests cover each field alone and all together, a note with no `# Related`, a link to a note that is not there (400), Undo and the 409.

### Edit page for subjects and journals (step U7d)

- `note-edit.tsx` and `note-editor.tsx` become this page. `use-note-save.ts` sends the new fields in the same save. The draft, the offline queue and the conflict page stay as they are.
- The page leaves out the facts, goals and card while it is open. They show again after Done. Change the rule "One page" above in the same step.
- A journal with `audio` in its frontmatter gets the Recording part, with the `AudioPlayer` of today. The transcript is the body of the note. With the home server away, the player shows its error of today and the text can still change.
- `copy.voice.transcript` becomes "Transcript". The new words go to `app/src/content/notes.ts`.
- Done when: tests cover an edit of the title, text, date and link in one Undo, an offline edit that sends later, a journal with a recording, and Done, back, Escape and Cmd+Enter.

### One save for a to-do (step U7e, engine only)

- Today the text and priority go through `POST /api/edit-todo`, the date through `POST /api/move` and the home note through `POST /api/move-line`. One Save would make three writes and three Undos, and the `path::text` ref changes between them.
- `POST /api/edit-todo` takes any of `text`, `priority`, `toward`, `when` and `into` in one call. It checks each value first, writes once and returns the new ref. The two other routes stay for the menu. The agent tool `edit_todo` says that the date and links stay: change that text in `routes/table.ts`.
- The offline copy (`lib/sync/local-edit.ts`) makes the same change in one step.
- Done when: engine and app tests cover all five fields in one call with one Undo, a bad value that changes nothing, a repeating to-do, and a second send of the same `client_id`.

### Edit sheet for a to-do and a note (step U7f)

- Edit in the to-do menu and Edit on a note of type Note open it. It replaces `todo-edit-step.tsx`. The to-do menu and its other steps stay, because each is one tap.
- Three parts are real today: `onAway` on `Sheet` and `openSheet()`, and `save` on `AddToolbar`. The rest of the sheet is in `app/src/mocks/editor-edit-sheet.tsx` and `editor-sheet-form.tsx`.
- **What saves.** The checkmark, a tap outside, a swipe down, Escape and the back button all do the same save. Tie `onAway` to it. Escape closes an open @ list first. With no change, the sheet closes and writes nothing.
- **What asks.** Only the X, and only after a change. "Keep editing" opens the sheet again with the text that the owner typed.
- **An empty title** keeps the sheet open and shows "Add a name to save.". Put this text in `app/src/content/`.
- **A tab change.** `goTab()` calls `closeAllLayers()`, which removes the history entry of the sheet and cannot close a sheet with an empty title. The rule: `goTab()` saves and closes each sheet first. If a sheet stays open, the tab does not change, the sheet keeps its history entry, and the message shows.
- The save goes through `saveFlow`, which gives the toast, Undo and the offline queue. The mock has its own toast.
- A name in the text shows as `@Name` and stays a link in the file (`namesAsLinks`, `linksAsNames`).
- The text box under the name of a to-do waits for step U7i. Until then a to-do has only its name line, and the sheet does not show the box.
- A note saves through `PUT /api/notes/`, with the tags in the text as in U7a. If the note changed since the sheet opened, the conflict page of today opens.
- Offline, the save goes to the queue and the toast says so, as for each change today.
- Done when: tests cover one save with a new name, date, link and priority, each of the five ways to save, a close with no change (no write), the X with and without a change, "Keep editing" with the typed text, an empty title for each way out and for a tab change, a to-do with a name and a tag in its text, Undo, and an offline save.

### Goals on the edit page (step U7g)

- The page saves through `POST /api/goal-fields`: title, `description` (the text), why, when and areas, with `base`. The refusal check of `lib/sync/goal-writes.ts` stays.
- A target opens `targetSheet()`, which saves by itself as today. A to-do opens the sheet of U7f. The lists show open lines only. The goal page keeps its circles, counts and pages.
- It replaces `goal-field-sheet.tsx`. Edit on the goal page opens it in place of the raw note body. The rows on the edit page have no pencil: a tap on the row opens it. The menu rows that pause, finish or archive a goal stay.
- Done when: tests cover an edit of each field, a tap on a target and on a to-do, and a goal that changed on the home server while the page was open. Keep the E1 and E2 mock: T1 imports it, and P28i deletes both.

### New journal entry (step U7h)

- `/journal` opens the page of U7d for a note that is not there yet. It keeps the draft. It sends on Done or when the owner leaves, and an empty page sends nothing. This is the behaviour of today.
- The file button of the journal screen stays, after the other tools. The mock does not show it.
- Delete `screens/journal/`. Keep `components/toolbar/`: the Add panel's tool bar uses it.
- Done when: tests cover a new entry with a title, date, link and file, a draft that is there after a restart, and an empty page.

### Text under a to-do (step U7i)

- A to-do is one line in a note today, so no file can hold the text that E2 and the goal rows show. The owner picks the format (owner choice E).
- With the agent's pick, the text is lines with two spaces in front, right under the to-do line. Then `engine/shared/line/` reads and writes them, and each write that moves, ends, rolls forward or deletes a to-do takes them along. Undo puts them back. `POST /api/edit-todo` and the add route get `details`.
- A target already keeps its rows as indented lines with a box. An indented line with no box is text.
- Done when: engine tests cover add, edit, move to another note, done, a repeating to-do, delete and Undo with text under the line, and a note with no such text stays the same.
