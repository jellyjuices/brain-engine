# Editor audit (U7)

The owner said the editor pages are a mess. This doc lists every place in `app/src` where the owner writes or changes a thing. It then says why the experience is poor, and compares three ways to fix it. The mocks are in `app/src/mocks/editor.stories.tsx` (Storybook: Mocks / Editor pages, E1 to E3).

What was meant: [one-editor-spec.md](one-editor-spec.md) (one box, one tool bar, save while you type, Done closes) and [add-panel-behaviours.md](add-panel-behaviours.md).

## 1. The variants today

18 variants. Paths are under `app/src/`.

| # | Variant | Opens from | Shape | Fields | Text part | Save and close |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Note page editor (`screens/note/note-editor.tsx`) | Tap the body, Edit in the note menu, the pencil on a goal | Page, in place | Body, tags in the tool bar | `AddInput` + `AddToolbar` page bar | Saves after a 3 second pause. Done, back, Escape and Cmd+Enter close. Save state in the header |
| 2 | Add panel, to-do (`components/add-panel/`) | Add, then To-do | Blob | Text, date, priority, home chips | `AddInput` + `AddToolbar` blob bar | Add button turns into Save. Cmd+Enter saves. Scrim closes and keeps a draft |
| 3 | Add panel, journal | Add, then Journal | Blob | Text, date, voice | Same as 2, with List, Full screen and voice | Same as 2 |
| 4 | Add panel, note | Add, then Note, then a subject sheet | Blob | Text | Same as 3, no voice | Same as 2 |
| 5 | Journal screen (`screens/journal/journal.tsx`) | Brain, Journal folder, Add | Page | Title, date, About, text, file | `TextField` + `TextArea` + old `Toolbar` | No button. Sends when the owner leaves the page |
| 6 | To-do edit step (`components/todo-sheet/todo-edit-step.tsx`) | Tap a to-do, then Edit | Sheet step | One line of text | `TextField` | Save button or Enter. Toast "Edited" |
| 7 | To-do done and archive steps (`todo-resolve-step.tsx`) | To-do menu | Sheet step | What happened | `TextField` multiline | Mark done button |
| 8 | To-do detail steps (date, priority, tags, waiting) | To-do menu, one row each | Sheet steps | One field each | Calendar, list, `TagPicker`, `TextField` | A tap saves at once, tags have their own Save |
| 9 | Inbox done step (`components/inbox-sheet/`) | Tap an Inbox row | Sheet step | What happened | `TextField` multiline | Mark done button |
| 10 | New subject step (`picker-sheet/subject-new-step.tsx`) | Subject picker | Sheet step | Name, kind | `TextField` | Enter or "Add and sort" |
| 11 | Goal field sheet (`screens/goal/goal-field-sheet.tsx`) | Tap About, Why or When on a goal | Sheet | One field | `TextField` | Save button. Asks "Leave without saving?" |
| 12 | Add target (`screens/goal/add-target-field.tsx`) | Bottom of Targets | Inline field | One line | `TextField` + plus button | Enter or plus |
| 13 | Title rename (`components/page-header/page-title.tsx`) | Tap the title on a note or goal | Inline | Title | Editable span | Blur or Enter. Escape undoes |
| 14 | Resource page (`screens/resource/resource.tsx`) | Add, Other, Resource | Page | Title, body, tags, file | Plain input + `AddInput` + page bar, no List | Done at the bottom makes it. No draft |
| 15 | Intake answer (`screens/intake/`) | Add, Other, Intake | Page | Answer | `TextArea` | Next or Later. No draft |
| 16 | Goal builder (`screens/build/goal-build.tsx`) | Add, Other, Goal | Wizard, 4 steps | Name, why, to-dos, life areas | `TextField` | Saves on the last step |
| 17 | Subject builder (`screens/build/subject-build.tsx`) | Add, Other, Person, Place or Thing | Wizard, 3 steps | Name, birthday, links, notes | `TextField`, `DateField` | Saves at step 1, then each step |
| 18 | Person facts (`components/facts/`) | Add birthday, Add partner | Sheet | One fact | Calendar or picker | Save button |

No editor exists for: a target's text, a filed fact or feeling line, an open question, a Timeline line, an Inbox capture's text, a found line on the check screen, a birthday once set.

## 2. Why it is poor

**P1. Three save models for the same act.** The note page saves while you type (1). The blob and every sheet wait for a Save button (2 to 11). The journal screen sends when you leave, with no button at all (5). The owner can never trust one habit. Done closes in 1 but makes a new thing in 14.

**P2. Text loses its powers when you edit it.** A to-do typed in the blob (2) has bold, `@Mika`, `#health` and a date. Edit it later (6) and it is one plain line with the raw marks. Goal fields (11), the journal screen (5), intake (15) and both builders are plain too. Only 5 of 18 variants use the shared box.

**P3. One thing has many editors.** A goal has four: the title in place (13), a sheet per field (11), an inline target field (12) and the whole body on the note page (1). A journal entry has two writers with different fields: the blob (3) has voice and no title, the screen (5) has a title and About and no marks. A to-do has six steps for its parts (6 to 8).

**P4. Fields are hidden or spread out.** To change a to-do's text, date and priority, the owner opens the sheet three times. Note tags sit in the tool bar's corner (1). The title has no cue that it can change (13). A goal shows its fields on the page, but the body editor shows them as raw text.

**P5. Tools move and keys change.** The tool bar is a blob bar (2 to 4), a page bar (1, 14) or the old bar (5). List shows in some and not in others. Cmd+Enter saves in the blob, closes on the note page and does nothing in 5, 14 and 15.

**P6. Exits are not safe.** Only the goal field sheet asks before it throws away text (11). The to-do edit step, resource page, intake and builders lose text on back with no draft. The subject builder keeps a half-made subject if the owner leaves.

**P7. The feedback differs.** Toasts say "Added to", "Saved to", "Changed", "Edited" or "Tags saved" for the same kind of act. Only the note page shows a save state.

**P8. Gaps.** Many lines the owner can see cannot be changed at all (see the end of section 1). The owner must find the raw line in a note body to fix it.

## 3. Three approaches

Each mock has a switch at the top: Note, To-do, Journal, Goal. Each kind opens in the same editor.

**E1. One editor page.** Every thing opens in the same page editor: the note page editor (1) grows to fit every kind. The header shows the kind and the save state, with Done. The title changes in place. A "Details" list shows the kind's fields as rows (When, About what, Priority, Tags, Why), each opens a picker sheet. Goal targets sit below as rows. The body is the shared box and page tool bar. Saves while you type. The blob stays for a quick add. Its Full screen opens this page.
Replaces 1, 5, 6, 11, 14 and the body path of 3. Story: `E1OneEditorPage`.

**E2. One edit sheet.** Every thing opens in one sheet over where the owner is, as the to-do sheet does today. The first line of the box is the name. The fields are chips under the box, and each opens a step in the same sheet. One Save button. If the owner closes with changes, the sheet asks "Leave without saving?". Long notes still need a page.
Replaces 6, 8, 11 and 18, and the edit path of 1 for short things. Story: `E2OneEditSheet`.

**E3. Edit in place.** No edit mode. The page that shows a thing is the editor. Tap the body and type, the tool bar comes up. Tap a field chip and its picker shows in the tool bar's drawer. Tick a target in place. Saves while you type. The header shows the save state and one Undo for the visit. No Done.
Replaces 1, 6, 8, 11, 12 and 13. Story: `E3EditInPlace`.

| | E1 one page (pick) | E2 one sheet | E3 in place |
| --- | --- | --- | --- |
| Save model | Saves while you type | Save button and a guard | Saves while you type |
| Fixes P1 to P4 | All four | P1 and P3 in part. Long text stays on a page | All four |
| Long notes and journal | Good | Poor | Good |
| Fits today's parts | Grows the note page editor | Grows the to-do sheet | Needs a live box on the read page |
| Risk | Low. Most parts exist | Medium. Two shapes remain | High. Link taps and typing share one surface |
| Build size | Medium | Medium | Large |

My pick is E1. It finishes what the one-editor spec started, it fits every kind and every length, and it reuses the most built parts. E3 is the best feel but the largest risk. It can follow E1 later, as the same page with no Done.
