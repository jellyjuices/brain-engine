# Plan: pages overhaul

Status: waiting for the owner. Nothing here is built yet.

A page is the screen of one person, subject, project or goal (`screens/note/`). Today a page has two screens: Read (`note-read.tsx`) and Edit (`?edit`, `note-edit.tsx`). The edit is sent to the home server only when the owner leaves the Edit screen.

## Problems

- Two screens for one page. The owner taps Edit, types, then leaves to save.
- The save waits until the owner leaves. A closed app keeps the edit only on this device.
- The title of a note page cannot change in the app. Goals now rename in place. Other pages do not.
- Each page type puts its parts in its own order (facts, tags, goals, card, body, linked from).

## Steps

1. **One page, edit in place (P1).** The body on the Read screen is the editor. A tap on the text puts the cursor there. The tool bar shows only while the body has focus. Done shows in the header while the body has focus. The `?edit` route opens the same screen with the cursor in the body.
   Done when: there is no separate Edit screen, and the edit tests pass on the one screen.
2. **Save while you type (P2).** After a pause of 3 seconds, the edit goes to the home server. The header says Saving…, then Saved. Offline, it says Saved on this device. Leaving still sends the edit.
   Done when: a test types, waits, and sees one edit in the outbox and "Saved" in the header.
3. **Rename any page in place (P3).** The page title is text you type into, as on goals. Needs a new route, `POST /api/rename`, that changes the title and moves the file to the new slug, and fixes every link to it in one undoable change.
   Done when: an engine test renames a person and every link to them still opens the page.
4. **One order of parts (P4).** Every page shows: title and facts, tags, goals, to-dos, notes (the body), linked from. A part with nothing to show is not drawn.
   Done when: a table test checks the order for each page type.
5. **Tidy (P5).** Delete `note-edit.tsx`, `NoteLoading` copies and other parts the steps above leave unused.

## Decisions for the owner

1. **Save while you type (P2).** Each pause makes one change on the home server and one Undo step. Pick:
   - Save after a pause (my pick). The edit is safe at once. The change list gets more steps.
   - Save only on Done or leave, as today. Fewer steps, but a closed app keeps the edit only on this device.
2. **Rename moves the file (P3).** Pick:
   - Move the file and fix every link (my pick). The file name matches the title.
   - Change only the title in the file. Safer, but the file name stays the old one.
