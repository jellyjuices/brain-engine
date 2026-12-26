# Words spec: one word for one meaning

State: part approved, 2026-12-26. Nothing in the app has changed. The owner chose "Get details", "Search", "Syncing…" and "Could not sync". Section 4 lists the words that still need a yes.

Source: all 769 texts in `app/src/content/*.ts`, the reports in `engine/src/reports/reports.ts`, and the server messages that reach a screen. The mocks in `app/src/mocks/` are not in the map. Each mock takes the words below when it is built.

A name such as `sync.tried` is the key of the text in `app/src/content/`.

## 1. Texts that are wrong now

These texts mislead the owner. They are more important than style.

| #   | Where                                                  | It says now                                          | Problem                                                                          | New text                             |
| --- | ------------------------------------------------------ | ---------------------------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------ |
| B1  | Unlink two goals (`tieGoals`, `goals.options.deleted`) | "Deleted", then the name of the other goal           | It reads as if the other goal is deleted. Only the link is gone                  | "Link removed", then the name        |
| B2  | Message after an add to Inbox (`sort.move`)            | Button "Move"                                        | The button opens Inbox. It moves nothing                                         | "Open Inbox"                         |
| B3  | To-do menu (`todo.moveToSomeday`)                      | "Snooze"                                             | The to-do does not come back by itself. The next message says "Moved to Someday" | "Move to Someday"                    |
| B4  | Settings (`settings.unsent`)                           | "Not synced"                                         | These changes only wait. "Unable to sync" is the real problem                    | "Syncing…"                           |
| B5  | Message after Put on hold (`todo.putOnHold`)           | "Put on hold"                                        | It is the same text as the button, so it reads as an action                      | "On hold"                            |
| B6  | Inbox button, read aloud (`nav.inboxCount`)            | "Inbox, 1 items"                                     | Wrong for 1                                                                      | "Inbox, 1 to sort"                   |
| B7  | Open count, read aloud (`common.openTodos`)            | "1 open to-dos"                                      | Wrong for 1                                                                      | "1 open to-do"                       |
| B8  | Delete a note (`notes.deleteBody`)                     | "1 line in other notes link to it."                  | Wrong for 1                                                                      | "1 line in other notes links to it." |
| B9  | Delete a note (`notes.deleteWithLinks`)                | "Delete and its 3 links"                             | Not a sentence                                                                   | "Delete with 3 links"                |
| B10 | Weekly report (`weeklyMarkdown`)                       | "Weekly review", opened from a row named "This week" | Two names. The intent says there is no weekly review                             | "This week"                          |
| B11 | Kind of a note (`typeWord`)                            | "Lens"                                               | A code word that the owner list does not have                                    | "Me", as the folder is named         |

## 2. The map: one meaning, many words

### Save and sync

| Meaning                                     | Words in the app now                                                                                                                             | One text                                                   |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------- |
| The change is on this device and goes later | "Saved offline", "Saved. Will sync later", "Saved on this device", "Waiting for a signal", "Not synced", "Edit not synced yet", "Done · offline" | "Syncing…". With no internet, "You are offline." shows too |
| The change goes now                         | "Sending", "Saving", "Saving…"                                                                                                                   | "Syncing…"                                                 |
| The home server said no                     | "Unable to sync", "This change did not sync", "1 change didn't sync", "Your home server refused it"                                              | "Could not sync"                                           |
| All changes arrived                         | "Everything synced", "Synced 3:40 p.m."                                                                                                          | "Synced"                                                   |
| Send it one more time                       | "Try again", then "Sent again"                                                                                                                   | "Try again", then "Syncing…"                               |
| Write my version over the other one         | "Force push", "Pushed", "Keep mine", "Kept yours"                                                                                                | "Keep your version", "Kept your version"                   |
| Take the other version                      | "Keep home server version", "Delete my version"                                                                                                  | "Keep the home server version"                             |

### Actions

| Meaning                                  | Words in the app now                                                                      | One word                                                                |
| ---------------------------------------- | ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Go to the page of this item              | "Get details", "View", "View to-do", "See"                                                | **Get details**. "View" means a to-do list view only                    |
| Go to another place or app               | "Move" (opens Inbox), "View timeline", "Open in Figma"                                    | **Open** and the name of the place: "Open Inbox"                        |
| Look for a thing by words                | "Search people…", "Search or add a name", "Find a subject", "Find or add a tag"           | **Search**                                                              |
| Take one thing from a list or a calendar | "Pick a day", "Pick a subject", "Choose a version", "Choose which version", "Set to"      | **Pick**. The owner types to search, then taps to pick                  |
| Write in a box                           | "Enter a to-do", "Type or paste", "Write a note for", "Tap to add notes"                  | **Type**                                                                |
| Change words or a field                  | "Edit", "Edited", "Change", "Changed name to", "Priority changed", "Goal changed"         | **Edit**, **Edited**. "Changed" means the home server has a new version |
| It is gone from the brain                | "Delete", "Idea removed", "Remove row"                                                    | **Delete**, **Deleted**                                                 |
| It comes off this item, but it stays     | "Remove", "Link removed", "Deleted" (a goal link)                                         | **Remove**, **Removed**                                                 |
| Say no to a goal idea                    | "Decline", then "Idea removed"                                                            | "Decline", then "Declined"                                              |
| Say no to a question in a sheet          | "Cancel", "Go back", "Keep it", "Keep on"                                                 | **Cancel**. "Keep editing" stays, because typed words are at risk       |
| Warn before a delete                     | "This cannot be undone.", "You cannot get it back.", "will be gone"                       | "You cannot undo this."                                                 |
| Make a new thing                         | "Add", "Make a goal", "New", "Write", "Save" (the why), "Done" (a resource)               | **Add**                                                                 |
| Keep an edit                             | "Save"                                                                                    | **Save**                                                                |
| Finish a to-do, goal or question         | "Done", "Mark done", "Marked done", "Done, no answer needed", "Mark not done", "Not done" | **Done**, **Not done**                                                  |
| Leave a page that saves by itself        | "Done"                                                                                    | **Done**                                                                |

### Things

| Meaning                                              | Words in the app now                                                             | One word                                                    |
| ---------------------------------------------------- | -------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| A page about a person, place, thing, project or area | "subject", "note", "people, projects and notes", "people, projects and subjects" | **Subject**                                                 |
| Words the owner keeps that are not a to-do           | "note", "line", "Not a to-do"                                                    | **Note**                                                    |
| All that the owner wrote                             | "your notes", "your brain"                                                       | **Your notes**. "Brain" is the app and its tab              |
| A part of life                                       | "Life areas", "Areas"                                                            | **Areas**                                                   |
| A to-do that needs another person or thing           | "On hold", "Waiting", "On someone", "Waiting on someone"                         | **On hold**. The reason is "Waiting on" and the name        |
| No day is set                                        | "No date", "Someday"                                                             | Keep both. No date: not decided. Someday: decided, not soon |
| What happened, by date                               | "Timeline", "History", "Lately", "Recent"                                        | **Timeline**. "Recent" is for past searches in Find         |
| The machine that holds the brain                     | "your home server", "the home server"                                            | **Your home server**                                        |
| Text that a helper wrote                             | "Generated", "Helper"                                                            | **Helper**                                                  |
| One report                                           | "Report", "Reports", "Weekly review"                                             | **Report**. The row name is the title                       |

### Messages

| Meaning                     | Words in the app now                                                                                                                    | One form                                            |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| This device has no internet | "You're offline", "Offline.", "No internet", "Connect to…"                                                                              | "You are offline."                                  |
| The home server is silent   | "Can't reach your home server", "The home server did not answer", "Your home server did not answer"                                     | "Cannot reach your home server."                    |
| A task failed               | "Couldn't load", "Could not read", "Something went wrong", "The check did not work", "No answer this time", "Not saved", "didn't work"  | "Could not" and the verb, then "Try again."         |
| Try later                   | "Try again soon", "Try again later", "Try again"                                                                                        | "Try again."                                        |
| Nothing to show             | "No matches", "None found.", "Nothing here yet", "No history", "No goals yet", "Nothing on hold", "No report here", "Everything synced" | "No" and the thing: "No goals"                      |
| The field can stay empty    | "(optional)" in 4 texts, no mark in others                                                                                              | "(optional)" after the label                        |
| Name of a typed thing       | “Name” with quotes, or Name with no quotes                                                                                              | No quotes for a subject name. Quotes for a sentence |

### Form of a text

1. Short forms are mixed. 25 lines use one, such as "couldn't" or "you're". Other lines say "could not" and "cannot". Use the full form:
   - "Could not": the app tried, and it failed. "Could not load goals."
   - "Cannot": it is not possible now. "Cannot reach your home server."
   - "You are": the state of the owner. "You are offline."
2. A button or a title has no period. A sentence has one.
3. A short message has no period: "Moved to Today".
4. A title says "Add a goal". Its button says "Add goal".
5. A busy text is one verb and "…": "Syncing…".
6. The app says "your", never "my" or "mine".

## 3. Meanings to add to the word list

The list in `docs/intent/README.md` has names but no meanings. Add these.

| Word           | Meaning                                                    |
| -------------- | ---------------------------------------------------------- |
| Add            | Make a new thing                                           |
| Edit, Save     | Change words, then keep the change                         |
| Done           | Finished. The record stays                                 |
| Delete         | Gone from the brain                                        |
| Remove         | Off this item. The thing itself stays                      |
| Archive        | Kept, but out of the way                                   |
| Move           | Go to another subject or another day                       |
| Sort           | Give an Inbox item its subject                             |
| Skip           | Not now. The next one shows                                |
| Get details    | Go to the page of this item                                |
| Open           | Go to another place or app, with its name                  |
| Search         | Look for a thing by words                                  |
| Pick           | Take one thing from a list or a calendar                   |
| On hold        | A to-do that waits for a person or a thing                 |
| Someday        | A to-do with no day, on purpose                            |
| Syncing…       | Saved on this device. It goes to the home server by itself |
| Could not sync | The home server refused it. The owner decides              |
| Subject        | A page about a person, place, thing, project or area       |
| Note           | Words the owner keeps that are not a to-do                 |

Add to the "never" list: snooze, force push, unable, view (as a button), find (as a verb), choose, enter, lens, review.

## 4. Changes to words that the owner chose before

The owner decided these on 2026-12-26:

- "Get details" stays.
- "Search" is the word, not "Find".
- "Syncing…" replaces "Waiting to sync" and all the words like it.
- "Could not sync" replaces "Unable to sync" (`to-dos.md` aim 11).

These still need the owner's yes. The doc changes first. The owner also asked when the app uses "Pick" and the full forms. Section 2 has the answer, and both need a yes.

| Old              | New                 | Doc                       | Why                                                  |
| ---------------- | ------------------- | ------------------------- | ---------------------------------------------------- |
| "Snooze"         | "Move to Someday"   | `to-dos.md`               | A snooze comes back by itself. This does not         |
| "Force push"     | "Keep your version" | `to-dos.md` aim 11        | It is a git word                                     |
| "Find" (tab)     | "Search"            | `README.md`, `find.md`    | The tab then has the same word as the search boxes   |
| "History" (goal) | "Timeline"          | `goals.md`, goals mock G1 | A subject already has a "Timeline" for the same idea |

## 5. Migration

One step is one commit. The texts and the tests that hold them change together: 101 of 244 app test files look for fixed text. The stored data does not change. No step needs `brain migrate`.

| Step                           | Work                                                                                                                                                                                     | Done when                                                            |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| 1. Word list                   | Put the meanings (section 3) in `docs/intent/README.md` and the list in `AGENTS.md`. Change `to-dos.md` and `goals.md` (section 4)                                                       | The docs and this file say the same                                  |
| 2. Wrong texts                 | Fix B1 to B11                                                                                                                                                                            | Each has the new text and a test for the count of 1 where it has one |
| 3. Unused texts                | Delete the 36 unused texts (section 6). Merge the repeats: "Delete" is stored 9 times, "Done" 7, "Today" 5                                                                               | A shared word is stored once, in `common.ts`                         |
| 4. Save and sync               | Change `sync.ts`, `toast.ts`, `inbox.ts`, `settings.ts`, `notes.ts`                                                                                                                      | The app shows only the texts in "Save and sync"                      |
| 5. Actions and things          | Change the rest of `content/*.ts`                                                                                                                                                        | No word from the "never" list is in `content/`                       |
| 6. Messages and form           | Full forms, periods, errors and empty texts                                                                                                                                              | No short form is in `content/`                                       |
| 7. Reports and server messages | Change `engine/src/reports/reports.ts`, and the messages that the app shows as they come: "capture", "front matter", "JSON"                                                              | No code word reaches a screen                                        |
| 8. Honest key names            | Rename keys that say another thing than their text: `todo.archive` and `inbox.archive` ("Delete"), `todo.moveToSomeday`, `intake.later` ("Skip"), `notes.keepMac`, `toast.changeDropped` | Each key has the word that it shows                                  |
| 9. Guard                       | Add a test that reads `content/` and fails on a "never" word or a short form                                                                                                             | The test runs in the gates                                           |

Steps 2 and 3 can start first, because they do not need the word list. B3 needs the yes in section 4.

## 6. Unused texts

No screen uses these 36 texts. One story uses `add.addPerson`.

- `add`: `journalHint`, `addingTo`, `nextTitle`, `afterTodo`, `input`, `when`, `addTo`, `mentionTitle`, `addToTitle`, `whenTitle`, `addPerson`, `addPlace`, `addThing`, `whenIs`, `thisNote`, `notSynced`
- `common`: `optional`, `chooseDay`, `notes`, `lastYear`, `lastMonth`, `nextYear`
- `toast`: `saved`, `resourceAdded`, `addedToNote`
- `todo`: `swipeDone`
- `sort`: `namedWith`, `resourceHow`, `resourceHint`, `ways.split`, `ways.intake`, `ways.enrich`, `resourceKept`, `addResource`
- `voice`: `listening`, `spokenKicker`
