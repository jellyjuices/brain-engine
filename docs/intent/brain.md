# Intent: Brain

**Intent:** browse everything the owner knows, and open one full view of any subject that shows it all, over time. Brain is also where the owner deep dives on a subject when they need to.

## Problem

- What the owner knows about one subject, like a client, is spread across many notes.
- They cannot tell if something has always been bad or only lately.
- On flat days they feel they got nothing done, and have no proof otherwise.
- Related links are shown in several overlapping lists.

## Aims

1. Every subject opens one full view with: a short summary, current state, open to-dos, feelings, a dated timeline, and links.
2. The timeline shows every dated line about the subject, newest first: facts, feelings, done to-dos and their notes, sorted bits from journal entries.
3. Timeline filters sit behind one Filter button.
4. Feelings show in the owner's own phrases, grouped by what each one is about, named in their words (for example "the people" or "the work"). A feeling line keeps this as `· about <their words>`. There is no number or rating.
5. People show as a row of faces. All other links are grouped by kind, each with why it is linked.
6. Person views add key facts (birthday, partner, what we do together) and gift ideas.
7. The Brain tab lets the owner browse areas, projects, people and events first, then every other type.
8. Decisions and Wins not tied to a goal live in Brain.
9. Looking back is on demand: the owner opens a timeline or uses Search. Nothing prompts them.
10. The owner can drill down from a subject view into more metrics and detail, all the way to the source files.
11. From any subject, the owner can open Connections to see how it links to other items (see [connections.md](connections.md)).
12. From any subject, the owner can open what changed: its dated lines by month, each marked as written by the owner, a helper or a file, with the count of lines added after the owner last wrote. On a line, "Not what I think now" adds a new dated line from the owner. The old line stays.

## User

The owner, before they meet someone, when they weigh a client, when they want the whole picture of one part of their life, or when they need to deep dive on one subject.

## Constraints

- One layout for every subject type. Goals and decisions have their own layouts (see [goals.md](goals.md), [decisions.md](decisions.md)).
- Parts with no content do not show.
- The description shows once. No section repeats it.
- Names only, never raw Markdown links.
- Edit, Add note, Tags and Delete sit in a ⋯ menu.
- Delete on a note asks once. If other notes link to it, the sheet offers Delete, and Delete with N links. The second removes relation lines and link parts, never a to-do or fact line. One Undo.
- A note line on a subject (a fact, feeling or note under `# Notes`) can move to another subject, for example from Kevin the person to Kevin the thing. Move on the line opens the same subject picker as a to-do. The line keeps its date and words. One Undo. A whole subject note never moves (owner, 2026-12-29).
- Feelings about a subject are dated `# Notes` lines marked `feeling`: `- 2026-11-12 · feeling · I think the people are nice but I am concerned about the amount of work and intensity · about the work`
- A helper groups feeling quotes by what they are about. The owner drags a quote to fix it. A helper never labels their mood.
- Feelings about the owner themselves live in lenses (see [me-and-intake.md](me-and-intake.md)).
- Lines from other notes that link here show through backlinks. Nothing is copied.
- On a subject's card, "notes linked to it" means notes that link to the subject, minus areas, lenses, daily notes and captures. An area links to many subjects, so its to-dos would be noise on each card.
- Related also holds the links of the subject's own events, so a visit's background notes (like the health history) show on the person's card.
- In the Timeline, the subject's own note and its events count whole. Any other note counts only the lines that link to the subject.
- Search picks the subject a search is about: an exact title or slug first, then a title that holds every word. Ties go to who and what before doing and knowing: Person, Group, Place, Thing, Topic, Project, Event, Note, Area, Lens.
- No set review, no streaks, no missed-day counts.
- The archive holds every finished note and stays searchable.

## Not built yet

This file is the intent. The app does not do these parts yet. The step IDs are in [roadmap.md](../roadmap.md).

- Feelings grouped by what they are about, the row of faces, gift ideas and the Filter button (aims 1 to 6). Step U1. The page shows the card, facts, Soon, Lately and Related today.
- The timeline and what changed, with "Not what I think now" (aims 2, 3 and 12). Steps Q6 and Q7.
- Decisions and Wins in the Brain tab (aim 8). Steps U2b to U2d. The folders today are Areas, Projects, People, Groups, Places, Things, Topics, Events, Journal, Resources and Me.
- Connections (aim 11). Step U1.
