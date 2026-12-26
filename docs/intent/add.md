# Intent: Add

**Intent:** get a thought out of the owner's head in under 10 seconds, and show them where it went.

## Problem

- A to-do in their head costs energy until it is saved.
- When they feel overwhelmed, they need to dump a lot of text, not fill in a form.
- After they save something, they do not see where it went, so it feels pointless.

## Aims

1. A to-do is saved in one line, in under 10 seconds, with no choice of where it goes.
2. A long journal entry can be dumped in one box. Its bits are sorted later.
3. While they type, search suggests a home and shows similar entries.
4. After every save, the owner sees which subject it joined, and can change it in one tap.
5. Bigger things start from the same place, through a step-by-step builder.
6. Adding from inside a subject or goal fills in About what? on its own.

## User

The owner, on a small screen between tasks, or on a large one mid-work. Often tired. Often has one hand free.

## Constraints

- The + sits in the middle of the tab bar on the top-level pages: To-dos, Goals, Search and Brain. A subpage has no tab bar (owner, 2026-12-25). A subject or goal page has its own way to add. Add opens over the current screen. It is never the first screen.
- - asks "What do you want to add?".
- Quick choices: **To-do** (default), **Journal**, **Note**, **Other**. Other opens a list: Intake, the step-by-step builders and Resource.
- A **Note** always belongs to one person or subject. The owner picks it first, in a sheet, and cannot write a note with none. The Note box says who it is for. A save writes the note into that person's or subject's own note, under its `# Notes` heading, with the date. It makes no journal entry. It never waits in Inbox, because the owner named the place. The toast says "Added to <name>" and Undo takes it back in one step.
- Step-by-step builders: **Decision**, **Event**, **Person**, **Project**, **Place**, **Thing**.
- A **Goal** needs only a name, in one small sheet. The owner adds the why, targets and to-dos on the goal page.
- A **Resource** is a file or a long pasted text. The owner picks a text file from this device, or pastes or types into one box (60 KB at most). Done saves it whole as a note in `resources/` with the `reference` tag. Its title is the title the owner types, or the file name, or its first words. Done also asks the helper to break it up into to-dos and notes. The owner ticks nothing.
- About what? and When? are optional. About what? comes first.
- The owner can still link a subject by hand. A suggestion never replaces their pick.
- No title field. The first line is the title.
- No blank note editor with no subject. A note starts only from a person or subject. The owner edits entries; they do not start loose notes from scratch.
- The mic in the Add panel turns speech into a journal entry. See [voice.md](voice.md).
- Every to-do and journal entry added in the app waits in Inbox first, even with a subject, tag or person picked. The owner sorts it there. Nothing is filed out of sight. A Note is the one exception: it never waits in Inbox. See [helpers.md](helpers.md).
- A helper's add (the `add` tool) still files at once when it names a subject or person. A tag only labels it: see [tags.md](tags.md).
- "Move" on the toast opens Inbox. It never deletes the add. "Undo" is the only way to take an add back.
- Each journal entry is its own journal note, kept whole and dated. A day can have many. Its title comes from its first words, and the owner can change it. Each sorted bit links back to it.
- Each journal entry also shows as a row in Inbox. With the home helper on, the helper reads it, and the owner checks what it found before anything is added. With the helper off, it waits for a Claude chat to be split into bits. See [helpers.md](helpers.md) aim 2 and [found-check-spec.md](../design/found-check-spec.md). A resource shows the same way.
- An add and a journal entry carry the day and time where the home server is, also when the device sends the time in UTC.
- An add that is cut off can be picked up where it stopped.

## Not built yet

This file is the intent. The app does not do these parts yet. The step IDs are in [roadmap.md](../roadmap.md).

- The Decision, Event and Project builders. The Other list has Goal, Person, Place and Thing today. No roadmap step names these three builders.
