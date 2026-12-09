# Spec: one editor

The note page editor and the Add panel boxes draw from the same shared parts (`components/live-input/`, `AddInput`, `AddToolbar`). Each box keeps only the differences its job needs. Intent: [add.md](../intent/add.md). Add panel behaviours: [add-panel-behaviours.md](add-panel-behaviours.md).

The note page editor is the Edit screen of a person, subject or goal (`screens/note/note-edit.tsx`). The Add panel boxes are the to-do, journal and Note boxes (`components/add-panel/`, `components/add-input/`).

## Rules

- One set of tools in one order: Bold, Italic, List, Tag, Date, Mention. A box's own tool goes last: Full screen in the journal and Note boxes, To-do on the note page.
- One live box. Marks show while the owner types in every box. The file keeps plain markdown.
- The note page keeps its own look: each tool shows its icon and its label, on the page background.
- The note page still saves when the owner leaves it. Done (top right), the back arrow, Cmd+Enter and a second Escape all save and go back. There is no Save button.
- The header says the save state: Edit, then Saving… while the owner types, then Saved on this device once the draft is kept.
- A name on the note page is still a link in the file. The box shows it as `@Maya Chen` in colour, as the Add boxes show a name.
- Typing stays smooth in a note of a few thousand words.

## Left to build

- **Drafts in the Add boxes** (roadmap U4): each box keeps its text with `useDraft` until it saves. Today only the journal screen and the note page use `useDraft`.
- **The journal screen** (`screens/journal/journal.tsx`) still uses `Toolbar` and `TextArea`. Move it to the shared box when that screen changes.
