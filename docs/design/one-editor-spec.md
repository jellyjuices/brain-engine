# Spec: one editor

The note page editor gets the tools the Add panel boxes have. Both draw from the same shared parts. Each box keeps only the differences its job needs. Roadmap step P7. Intent: [add.md](../intent/add.md). Add panel behaviours: [add-panel-behaviours.md](add-panel-behaviours.md).

The note page editor is the Edit screen of a person, subject or goal (`screens/note/note-edit.tsx`). The Add panel boxes are the to-do, journal and Note boxes (`components/add-panel/`, `components/add-input/`).

## Rules

- One set of tools in one order: Bold, Italic, List, Tag, Date, Mention. A box's own tool goes last: Full screen in the journal and Note boxes, To-do on the note page.
- One live box. Marks show while the owner types in every box. The file keeps plain markdown.
- The note page keeps its own look: each tool shows its icon and its label, on the page background.
- The note page still saves when the owner leaves it. The back arrow, Cmd+Enter and a second Escape all save and go back. There is no Save button.
- A name on the note page is still a link in the file. The box shows it as `@Maya Chen` in colour, as the Add boxes show a name.

## Gaps

Today's state per box, and what P7 does with each gap.

| Capability | To-do box | Journal box | Note box | Note page | Close the gap? | Why | From |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Bold | Yes | Yes | Yes | No | Yes | A note needs the same marks as a journal entry. | `useAddText`, `AddToolbar` |
| Italic | Yes | Yes | Yes | No | Yes | As Bold. | `useAddText`, `AddToolbar` |
| List | No | Yes | Yes | No | Yes. The to-do box keeps different | A note holds lists. A to-do is one line. | `prefixLines` in `lib/notes/markers.ts` |
| Cmd+B, Cmd+I | Yes | Yes | Yes | No | Yes | One key does one thing in every box. | `useAddText` |
| Marks show while typing | Bold, italic, names | Bold, italic, names, bullets | As journal | No. Stars and dashes show as typed | Yes | The owner sees bold as bold, not as stars. | `richSegments`, `renderLive`, `LIVE_CLASSES` |
| Headings, links and to-do lines shown as marks | No | No | No | No | Keep different. Only the note page gets them | Only a note page holds headings, links and to-do lines. | New marks in `lib/notes/live-marks.ts` |
| A tool shows when Bold, Italic or List is on | Yes | Yes | Yes | No | Yes | The owner sees how the next letters will look. | `formatState`, `pressed` on the tool buttons |
| Tag: the button and a typed `#` | Both put `#` at the caret and open the tag list above the tool bar. A selected word becomes the search | As to-do | As to-do | A typed `#` opens the list. The button opens a sheet | Yes | One tap, no sheet, and the keyboard stays up. | `insertTrigger`, `useMentions`, `MentionSuggestions` |
| What a tag pick does | The tag moves into the to-do's tags on save | `#tag` stays in the text | `#tag` stays in the text | The tag joins the note's tags, shown as chips above the tool bar | Keep different | A note page's tags belong to the whole note. | The `insert` option of `useMentions` |
| Mention: the button and a typed `@` | Both put `@` at the caret and open the list above the tool bar | As to-do | As to-do | A typed `@` opens the list. The button opens a "Link to a note" sheet | Yes | As Tag. On the note page the list offers every note, as the sheet does today. | `insertTrigger`, `useMentions`, `mentionSuggestions` |
| What a name pick writes | `@Maya` | `@Maya` | `@Maya` | A link to the note | Keep different | A link puts this note under "Linked from" on Maya's page. | The `insert` option of `useMentions`, a link mark |
| Date tool | Quick days above the tool bar. Sets When and shows a chip | Quick days. Sets the entry's day | As journal | A calendar sheet. Writes the date into the text | Keep different | Each date has its own job. A date in a note can be any day, past or future. | Nothing new |
| Date icon | `CalendarDotsIcon` | `CalendarDotsIcon` | `CalendarDotsIcon` | `CalendarBlankIcon` | Yes | One meaning, one glyph. | `CalendarDotsIcon` |
| Insert to-do | No | No | No | Yes | Keep different | Only a note page holds to-do lines in its text. | Nothing new |
| Full screen | No | Yes | Yes | Always full | Keep different | The note page fills the screen already. A to-do is one line. | Nothing new |
| Chip row: date and suggested homes | Yes | No | No | No | Keep different | Only a to-do has a When and a home to pick. | Nothing new |
| Cmd+Enter (Ctrl+Enter off a Mac) | Saves | Saves | Saves | Nothing | Yes | On the note page it saves and goes back, as the back arrow does. | The key check in `AddEditor`, moved into the shared hook |
| Enter and Shift+Enter | Line break | Line break | Line break | Line break | No gap | Enter alone never saves. | Nothing new |
| Escape | Closes the list, then the panel | As to-do | As to-do | Closes the list only | Yes | A second Escape saves and goes back, as the back arrow does. | `useEscape` in `use-add-panel.ts`, moved to `hooks/` |
| Tool bar with the on-screen keyboard up | Sits on the keyboard | As to-do | As to-do | Sits on the keyboard. The tab bar hides | No gap | Each keeps its own placement. | Nothing new |
| Tool taps keep the keyboard up | Yes | Yes | Yes | No. The keyboard closes and opens again on each tap | Yes | The keyboard stays put while the owner formats. | `keepFocus` in `add-panel/keep-focus.ts` |
| Tool bar look | Icons only, on the blob | As to-do | As to-do | Icon and label, on the page | Keep different | Each look fits what it sits on. The tools, their order and their states are shared. | `AddToolbar` with a page look |
| Tool order | Bold, Italic, Tag, Date, Mention | Bold, Italic, List, Tag, Date, Mention, Full screen | As journal | Date, Tag, Mention, To-do | Yes | One order everywhere. | `AddToolbar` |
| Undo after save | Toast with Undo | Toast with Undo | Toast with Undo | Toast with Undo | No gap | Undo takes the save back in one step. | `saveFlow` |
| Undo while typing (Cmd+Z) | Not reliable. A redraw of the marks can break it | As to-do | As to-do | Works. The box is plain text | Yes | The note page must not lose Cmd+Z when it moves to the live box. | Undo steps in the shared hook |
| Drafts kept on this device | No | No | No | Yes, per note | Yes | An add that is cut off can be picked up where it stopped (add.md). | `useDraft` |
| Paste | Plain text | Plain text | Plain text | Plain text | No gap | Pasted styles never come along. | `pasteText` |
| Spell check and a capital at the start of a sentence | Browser default | Browser default | Browser default | Set on | Yes | Every box checks spelling the same way. | The shared box sets both |
| The home server changed it too | No | No | No | Asks which version to keep | Keep different | Only the note page edits text that can also change on the home server. | Nothing new |

## Build work

For `build-ui` once the owner approves. Order matters: 1 to 4 come before the note page moves off `TextArea`.

1. **One live text hook.** Move `useAddText` out of `add-panel/` into a shared part folder, for example `components/live-input/`. It takes the box's starting text as markdown and reads it with `parseRich` (`lib/notes/rich-text.ts`). It takes whether lists show, and what a pick writes (the `insert` option `useMentions` already has). It returns `insert(Insertion)` for To-do and Date, and it keeps the caret while a sheet is open. `app/src/mocks/use-page-text.ts` shows the changes.
2. **One live box.** `AddInput` gets a page look, or the box moves into the same shared folder. The page look keeps today's `TextArea` type size and spacing. Every box sets `spellCheck` and `autoCapitalize="sentences"`.
3. **Marks for what a note holds.** `lib/notes/live-marks.ts` and `rich-segments.ts` learn headings, to-do lines (an empty box, not `[ ]`) and links. A link shows as `@Title` in the name colour. The file keeps the link. Test: every starter note, and a long note, come back the same, letter for letter, after `parseRich` then `richMarkdown`. Today `richMarkdown` can turn `*word*` into `_word_`; keep the owner's mark.
4. **Undo while typing.** The shared hook keeps its own undo steps for Cmd+Z and Cmd+Shift+Z, so a redraw never breaks undo.
5. **One tool bar.** `AddToolbar` gets a page look, `variant="secondary"`: today's `Toolbar` look, an icon with its label on the page background. Both looks share the tools, the order, the pressed state, `keepFocus` and the drawer slot for the lists. The note page passes its tag chips in `details`, a prop only the page look accepts (the chips sit on the tool bar's surface, below the drawer), and To-do as its last tool. `ToolbarButton` gains `pressed`. The journal screen still uses `Toolbar`; fold it in when that screen moves.
6. **Keys.** The Cmd+Enter check in `AddEditor` and `useEscape` in `use-add-panel.ts` move where both editors can use them. On the note page, Cmd+Enter and the second Escape do what the back arrow does.
7. **The note page list offers every note.** `mentionSuggestions` in `lib/notes/mention.ts` takes the kinds to offer. The note page offers every kind, so the Mention button can link a goal or a decision, as the sheet can today. The Add boxes keep subjects only.
8. **One date icon.** The note page uses `CalendarDotsIcon`.
9. **Smooth in a long note.** The box redraws its marks on each change. Check typing stays smooth in a note of a few thousand words.
10. **Drafts in the Add boxes.** A small step after P7, since it changes the Add panel: each box keeps its text with `useDraft` until it saves.

Tests: the round trip in 3, each tool on the note page, Cmd+Enter and Escape on the note page, and the caret kept across the Date sheet.

## Not in this step

The journal screen (`/journal`, `screens/journal/journal.tsx`) has a third editor on `TextArea`. It can move to the shared box once the note page has.

## Mock

`app/src/mocks/one-editor.stories.tsx`, under "Mocks/One editor".

- **A1 Maya's page: edit and format a note.** Select a word and tap Bold or Italic. Tap List on a line. The back arrow saves and shows the page.
- **A2 Money's page: name someone and add a tag.** Tap Mention and pick Maya Chen. Tap Tag and pick a tag: it joins the chips above the tool bar.
- **A3 Maya's page on a wide screen: write with keys.** Cmd+B, Cmd+I, `@` then Escape, and Cmd+Enter to save.

The mock shows a link as `@Name` and turns it back into a link on save. It does not show the pressed state, headings or to-do boxes as marks, or undo steps. Those need the build work above.
