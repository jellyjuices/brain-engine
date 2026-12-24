# Open questions spec

Screens for step N10 in [intake-tracks.md](../roadmap/intake-tracks.md). The owner approved the mock. It was deleted on 2026-12-11; git keeps `app/src/mocks/open-questions.stories.tsx`. The engine side is N9: an intake answer gives open questions and to-dos toward a goal.

## The line

- An open question is a note line in its subject, under `# Notes`: `- 2026-12-10 · open · Should the shed hold a workbench?`. It may end with `· by <model>` and `· from <link>`.
- Done: the head word `open` becomes `done <date>`: `- 2026-12-10 · done 2026-12-12 · Should the shed hold a workbench?`. The line stays in the note.
- Shared code in `engine/shared/line/open.ts`: `parseOpenLine`, `openLinesIn`, `closedLine`. The engine and the app both use it.

## A1 Check screen (Sort)

- Where: the check screen at `/check/<id>`, for a journal entry, a resource or an intake answer.
- Sections, in this order: To-dos, Open questions, Notes, Goal ideas. A section with no items does not show.
- An open question row: `TimelineEntry` with the date, the kind word "open question", the text and the subject chip. It is not in quotes. A tap moves it, like a note.
- A to-do with a goal shows the goal mark with the goal title (`TodoRow` `goal`). The engine sends the title as `goal` on the item.
- The title counts open questions too: "Add new to-dos, open questions and a note?".
- Keep and remove work as for every other item. Sent: the same keep request as today. The engine files a kept question as an open line.
- Reuse: `CheckForm`, `CheckSection`, `FoundItem`, `KeepRow`, `sectionCounts`.

## B1 Subject page

- Where: a subject page (not a resource page) with one or more open lines.
- A section "Open questions" with a count shows above the note body. Each line is a `TimelineEntry`: date, "open question", the text. The open lines do not show again in the note body.
- Tap a question: a sheet with the question as its title and two choices.
  - "Done, no answer needed": the line becomes done. Toast "Marked done". Sent: `POST /api/close-question` with `{ path, line }`.
  - "Delete" (red): the line goes. Toast "Deleted: <text>" with Undo, as for any filed line. Sent: `POST /api/delete-line` with `{ path, line }`.
- Both change the note on this device at once and go through the outbox, so they work offline.
- A done line shows in the note body as a plain dated note line with the question text.
- Reuse: `TimelineEntry`, `SectionHeader`, `List`, `MenuGroups` in a sheet like `noteMenuSheet`, `deleteFiledLine`, `saveFlow`.

## C1 Intake asks back

- `brain intake status --json` lists `openQuestions`: the open lines of the subjects that this session talks about, each with a `q-` id. An archived note, an inbox note and a line marked `· hard` stay out.
- `brain intake save <lens> "line" --revisits <q- id>` saves the answer and closes the question. One undo opens it again. When the line changed or is gone, the save changes nothing and says so.
- The helper asks one question back in a session at most. The intake skill holds that rule.

## C2 Answer in intake, from a subject page (step N11)

From the approved mock: `git show c16a6bb5~1:app/src/mocks/open-questions-subject.tsx` and `open-questions-intake.tsx` in the same folder.

- The B1 sheet gets a first choice in its own group: "Answer in intake" (primary, `ChatCircleTextIcon`, chevron).
- A tap opens the intake screen with that one question: the line "Open question · <subject>", the question, the answer box, "Skip" and "Next".
- Back and Skip return to the subject page. The question stays open.
- Next adds the answer to the subject as a dated note line and marks the question done, in one change with one Undo. Then the subject page shows again: the question is gone from the list and the answer is under Notes.
- Sent: `POST /api/note-entry` with a new optional field `closes`, the open line. When that line is changed or gone, the answer is still added and nothing is closed. The owner's words are never lost.
- It changes the note on this device at once and goes through the outbox, so it works offline. The question comes from the note on the device, not from `GET /api/intake/next`.
- No lens is needed. The answer belongs to the subject.

## Words

| Key           | Words                  |
| ------------- | ---------------------- |
| section       | Open questions         |
| kind          | open question          |
| answer choice | Answer in intake       |
| answer title  | Open question · <subject> |
| done choice   | Done, no answer needed |
| delete choice | Delete                 |
| done toast    | Marked done            |
