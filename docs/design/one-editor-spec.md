# Spec: one editor

The note page editor and the Add panel boxes draw from the same shared parts (`components/live-input/`, `AddInput`, `AddToolbar`). Each box keeps only the differences its job needs. Intent: [add.md](../intent/add.md). Add panel behaviours: [add-panel-behaviours.md](add-panel-behaviours.md).

The note page editor is the body of a person or subject page, edited in place (`screens/note/note-edit.tsx`, opened by `note-read.tsx`). The Add panel boxes are the to-do, journal and Note boxes (`components/add-panel/`, `components/add-input/`).

## Rules

- One set of tools in one order: Bold, Italic, List, Tag, Date, Mention. A box's own tool goes last: Full screen in the journal and Note boxes, To-do on the note page.
- One live box. Marks show while the owner types in every box. The file keeps plain markdown.
- The note page keeps its own look: each tool shows its icon and its label, on the page background.
- One page. A tap on the body text opens the editor in the same place. The title, facts, goals and card stay above it. A tap on a link or a row does its own job. `?edit=1` opens the page with the editor open.
- The title is text you type into on every page except an Inbox add and a person with a full name. Enter saves the new title in the file. The file name stays.
- Save while you type. After a 3 second pause the edit goes to the home server, with no toast. Done (top right), the back arrow, Cmd+Enter and a second Escape send the rest and close the editor. There is no Save button.
- The header says the save state: Edit, Saving… while the owner types, Saved on this device once the draft is kept, then Saved once the home server has it.
- One Undo per edit. On close, one toast names the page and offers Undo. Undo puts back the text from before the editor opened, however many sends it took.
- File names: `POST /api/file-names` (agent tool `fix_file_names`) gives each note the file name of its title and fixes every link. It is a dry run unless `write` is true. Run it in a clean-up.
- A name on the note page is still a link in the file. The box shows it as `@Maya Chen` in colour, as the Add boxes show a name.
- Typing stays smooth in a note of a few thousand words.

## Left to build

- **Drafts in the Add boxes** (roadmap U4): each box keeps its text with `useDraft` until it saves. Today only the journal screen and the note page use `useDraft`.
- **The journal screen** (`screens/journal/journal.tsx`) still uses `Toolbar` and `TextArea`. Move it to the shared box when that screen changes.
