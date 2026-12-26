# Intent: To-dos

**Intent:** show the owner what they have to do. It opens first, on Today, and answers "what now?" in 5 seconds.

## Problem

- To-dos with no date show as due today, so the list cannot be trusted.
- Focusing on one client or project takes too many steps.
- A done to-do often leads to the next one, and that link gets lost.

## Aims

1. The app opens on To-dos, on the Today view: overdue and due today.
2. Every to-do in Today has a real due date of today or earlier.
3. Standard views: Today, Soon, No date, On hold, By goal, All.
4. The owner can save their own views, for example one client.
5. One view shows at a time. Switching is one tap.
6. Ticking a to-do takes it off To-dos. It becomes a done line on its subject's timeline. It offers an optional note and one optional follow-up.
7. A to-do can point up to a goal. Date, people and subject are all optional.
8. If a rare entry is left unsorted, the "N to sort" banner shows. A tap on it opens Inbox.
9. A subject's page keeps all its to-dos in one list, open and done, in the note's order. A done one can be marked not done, edited or deleted from its sheet. The card at the top shows one "Soon" line: the next to-do, or the next event if it comes first, with its date shown once.
10. A repeating to-do is one line that rolls forward. It is never done for good. Done for now moves it to its next date and adds a dated line to the subject's history. Skip this time moves it on with no history line. Stop repeating makes it a normal to-do. No copies are made.
11. A change the home server refuses is never lost. It stays on the device, and the same banner space reads "Could not sync 1 note" or, for more, "Could not sync 3 notes". This shows before the "N to sort" banner, because the text is at risk. A tap opens the list of changes that did not sync. A tap on one opens a sheet: Delete, Try again, or Keep your version. Keep your version shows only for an edit to a note, because only an edit holds a version of the note. It writes the device's version in: it replaces the server's copy, or adds a new copy where the note was. For an add, Try again does that job.
12. A to-do can carry a priority: High or Low. No priority means normal. Priority orders a list. It never puts a to-do on Today.

## User

The owner, first thing in the day, or when they switch to work on one client.

## Constraints

- Today is a view of To-dos, not its own tab.
- Someday to-dos show under No date.
- Waiting on someone is a status (On hold), not a When answer.
- Tap a row: open its note. Tap the tick box: done. Long-press: the menu. On a wide screen, a tap on a row shows the to-do beside the list, and one more tap opens its note. Not built yet: step P28d.
- One menu everywhere: Done, Set a date, Priority (High, Normal, Low), Edit, Put on hold, Move to Someday, Tags, Move, Get details and Delete.
- Undo is always offered after done.
- Undo stores only the changed lines and checks they are still there. If another agent changed them since, undo stops and says so, and never overwrites their work.
- A follow-up with no When prefix is a to-do for today. The owner just said they need to do it, so it must show up. Prefixes work as in the `add` tool of `brain serve` ("tomorrow: call Dr").
- Putting a to-do on hold with a name that has no note makes a new Person or Thing note, so "search or create new" works the same from every screen.
- A to-do's stable ref is `path::text`. An event's ref is its note path. List numbers are for the terminal only, because they change.
- An open Decision with a `decide_by` date counts as one to-do on that date, with no line in the note. Its row has no circle and no menu, because there is no line to change. A tap opens the decision.
- An event is not a to-do, so its row never has a circle. An event with a date shows on Today on its own day. A tap opens the event. A past event does not show as overdue.
- A repeating to-do shows its repeat with its date, once, for example "Every week · Tue". Its sheet: Done for now, Skip this time, Edit, Stop repeating, Delete. Mark not done never applies to it.
- A repeat is the token `· every <rule>`, for example `· every week` or `· every month on the 1st`. `when done` counts the next date from the day it was done.
- Done copies left from before the rolling rule stay as history. Nothing is migrated.
- Search lives only in the Search tab.
- To-do lines live under `# To-dos` in the most specific note. To-dos with no subject go to General, `areas/general.md` (see [add.md](add.md)).
- One shared to-do line module reads and writes these lines everywhere. See [system.md](system.md).
- A goal link is the token `· toward [Goal](../goals/<slug>.md)`.
- By goal shows a to-do under each active goal that it points to, and under the active goal whose note it sits in. A goal that is paused, done or archived does not show.
- Today reads `due` only. A `· today` token without `due` does not count.
- Priority is the token `· priority high` or `· priority low`. On Today and Soon the date decides the group, then High, normal, Low. On the other views: priority, then date. A subject page keeps the note's order.

## Not built yet

This file is the intent. The app does not do these parts yet. The step IDs are in [roadmap.md](../roadmap.md).

- Saved own views (aim 4). Step U3.
- Events on Today, with no circle. Step P29.
- A "Moves me toward" row in the to-do menu, to point a to-do at a goal. No roadmap step. Today the owner links to-dos from the goal page.
- The subject timeline that a done to-do joins (aim 6). Step Q6. The done line is in the note today.

## Open questions

1. How the owner makes and edits a saved view.
