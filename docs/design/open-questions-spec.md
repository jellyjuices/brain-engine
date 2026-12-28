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

Step N11, not N10. The engine side is built. The sheet's first choice, "Answer in intake", is not built in the app yet.

- **When:** the owner's answer names a subject, and that subject has an open line. An open line in the lens note they talk about counts too, unless the lens is set to skip.
- **Which:** the oldest open line. Each one comes back at most once per session. A question about an unknown name goes first, so there is one question at a time.
- **How it reaches the helper:** `open` in `brain intake ask "<their words>" --lens <lens> --json`. Over MCP, `open_question` in the answer of `intake_save`, for an agent only. A look back, a hard line or an answer about self-harm brings none.
- **The answer:** `brain intake answer <note> "answer" --question "<words from it>"`, `POST /api/intake/answer` or the `intake_answer` tool. In one change, the line becomes `done <date>` and the answer goes under the same `# Notes` as a dated line. With no answer, the line only becomes done.
- **A pass** changes nothing. The question can come back in a later session.

## Words

| Key           | Words                  |
| ------------- | ---------------------- |
| section       | Open questions         |
| kind          | open question          |
| done choice   | Done, no answer needed |
| delete choice | Delete                 |
| done toast    | Marked done            |
