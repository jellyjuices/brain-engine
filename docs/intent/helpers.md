# Intent: Helpers

**Intent:** sorting is quick. The brain suggests where each add goes, nothing files itself, and the owner can always see what moved and fix it.

## Problem

- Sorting by hand is a chore the owner will not keep up.
- If things are filed out of sight, they cannot trust the brain.
- They need to know which text they wrote and which a helper wrote.

## Aims

1. While the owner types a to-do, the brain suggests subjects, with no AI: rules first, then fuzzy matching, then embeddings. A tap on a suggestion files it there. A guess never files itself, however sure it is. An add with no tap waits in Inbox, with its best guess shown, until the owner taps. An add that already has a date and a reference (an @name or a link to a subject) files at once into that subject and skips Inbox. In Sort, a row that has a date skips the When step, and a row that has a reference skips the About what step (owner said, 2026-12-15).
2. A journal entry or rant is saved in `journal/` at once. It also shows as a row in Inbox. With the helper on, the row shows a loading state while the entry is split. The helper splits it into bits: a to-do, a fact or a feeling, each with its subject. An intake answer also gives open questions and to-dos toward a goal ([me-and-intake.md](me-and-intake.md)). Bits about a choice going to that decision's note is V2. A feeling keeps what it is about as `· about <their words>`. Nothing is filed yet. When the split is done, a tap on the row opens a check screen with every bit. The owner keeps or removes each bit, then confirms. Only the kept bits are filed. The helper picks the most specific subject and uses General only for a bit about nothing more specific. Before it proposes a new subject, it looks for one that exists: by name, by the owner's kin words such as "mom", and by search. When no subject fits, it proposes a new one, such as a thing, topic or project. The check screen shows it as "Name (new)". The subject is made only when the owner keeps the bit. A bit the helper is not sure of says "Not sure where". Before the owner keeps anything, Read again asks the helper to read the source again. A resource shows as a row in Inbox, like a journal entry, and opens the same check screen. With the helper off, the row says it waits for a helper and opens the resource. For a journal entry, the row waits for a Claude chat the owner starts, with no loading state. Screens: [found-check-spec.md](../design/found-check-spec.md).
3. Adds that wait show as a count in the "N to sort" banner, never a pile. The banner opens Inbox. Each row there shows when it has a guess. A tap on the row opens the sort sheet with the guess first, and a tap on the guess files it.
4. After a sort, the owner sees which subject each line went to, with Move and Undo.
5. There is no Sort screen. To fix a line, the owner moves it or changes its tags where it lives. Tags never move a line: see [tags.md](tags.md).
6. A line the sort was unsure of carries `· check` on the line.
7. The sort learns from the owner's moves. It never asks them to rate it.
8. Every line a helper writes is marked, and the owner can see when and from what.
9. With no helper running, everything still works. Entries wait, and the owner can sort by hand.
10. A capture is deleted once it is sorted. Git history keeps it. This holds for a helper's sort and for the owner's own sort in Inbox.
11. A resource keeps its asks as `asks` on its note. The kinds are `split`, `enrich` and `intake`. The app sends `split` only. A helper does each one and takes it out of `asks`. The resource page shows a working row for each ask still there.
12. With no local model set up, the asks wait for a Claude chat the owner starts, or for the owner. With the local model add-on on, `brain serve` works through them on its own.

## User

The owner, a moment after they add something, and when they tap the "N to sort" banner.

## Constraints

- Local and free. No paid AI.
- No background Claude runs. Claude works only in a chat the owner starts.
- The model makes two live calls outside the job list: an answer to a question, and a summary of how one subject changed. Each starts on the owner's tap, reads lines the server picks, and writes nothing.
- The local model can be any model on any model server that speaks the OpenAI chat format. The brain has no code for one brand of model server, and it sends only fields of that format. The owner gives the address, the model name and, when needed, a token.
- A local model is an add-on, never a need. When the owner turns it on, it helps sort journal entries and rants. When it is off, they wait for a Claude chat or the owner.
- An agent that connects starts with a few tools: the ones it needs to look things up, add and tick a to-do. The other tools sit in groups, such as search, to-dos, notes, sort, goals, intake and server. The agent opens a group only when it needs it. The address can name the groups to start with, or all of them. Reason: every tool costs tokens in each session, and a small local model works worse with many tools.
- The sort runs on the home server, inside the brain server.
- Never invent a fact. When unsure, file to the best guess and add `· check` to the line.
- Never decide for the owner, diagnose them, or label them or their mood.
- Never delete a note. Move it to `.archive/`. A sorted capture is not a note: once its text is in its subject, delete it.
- Never edit `sources/`.
- Never speak first. The owner starts every talk.
- Every helper write carries `generated`. Only the owner adds `verified`.
- Each sort writes one log entry listing what went where, so undo works. A sort's lines and the delete of the capture are that one entry.
- A subject matches a text when its title, its first name (people) or one of its `aliases` shows in the text as whole words. The most specific type wins: event, person, group, place, thing, topic, project, then area. Other named people become `· with`, other named subjects `· re`.
- The `add` tool of `brain serve` files straight into a subject only with a When prefix and a match. With no prefix, "to-do or fact?" is a guess, so it goes to the inbox with the best match shown.
- An add in the app waits in Inbox, even with About what? or a person picked ([add.md](add.md)), unless it also has a date (aim 1). A helper's add that names a subject or person files at once, and no capture is written. A tag only labels the text as `#word`; it never picks where the text goes.
- A journal note keeps `sorted: false` in its frontmatter while it waits. A sort sets `sorted: <date>` and never changes the body. The slug comes from the title once. Links use the path, so they hold when the owner edits `title`.
- Only a person is offered a note. An app, brand, medicine, place or other proper noun never is: the owner asks for that note. A person needs 3 mentions in separate notes, or 2 when the owner says what they are to them ("my friend Sam"). The answer the owner gives in intake counts as one. The offer is "X came up again. Make a note?", never twice in one session. Reason: most names are passing mentions, and a note for each one is noise.
- `brain check` warns, and never rejects, when a filed note spells out a subject's title without linking it. A person with no note also warns, by the same count as the offer. A note that already links to a subject once is not warned about plain mentions of it. Each warning list stops at a fixed number of lines, so a big brain does not drown the owner.
- A resource's to-dos and notes link back to its note. Its intake questions go in a `# Intake` list on the resource note.
- The app never says work is moving when it waits for a helper.
- `AGENTS.md` and `.claude/rules/` must match this file.
