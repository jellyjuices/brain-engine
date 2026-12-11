# Ask spec

Built from the approved Mocks/Ask round 2 stories (`app/src/mocks/ask.stories.tsx`). Track Q steps Q4, Q9, Q12, Q6, Q7 and Q10b. All words live in `app/src/content/ask.ts` as `copy.ask`.

## Helper on or off

- The app reads `GET /api/jobs`. The helper is on only when `helper` is `"on"`. Both `"off"` and `"not answering"` count as off.
- The model only runs on a tap, or by itself for a Find query that ends in "?". A plain word search never calls it.

## Find (A1 to A5, D2)

- A1 plain search: a query that is not a question (`readQuestion(q).isQuestion` is false) reads `GET /api/card?q=` as today. `AnswerRow` stays.
- A question reads `GET /api/ask?q=` instead. The subject card shows first. Then the dated lines from `lines`, newest first, up to 8, under "What your notes say". They take the place of `AnswerRow`. Each row: the line text, the date and note title as the sub line, a link to the note. Then the other notes, as today.
- A2: with the helper on and a query that ends in "?", the answer starts by itself once the ask lines are in. A busy row shows "Finding the answer in your notes".
- With the helper on and any other query, an outlined "Get an answer" button with `SparkleIcon` shows under the results. A tap starts the answer. A plain search with no ask lines reads `GET /api/ask?q=` first, on the tap only.
- A3: the answer shows in large type under the results, then "From your notes" with one row per cited line: kind icon, note title, "Nov 28 · line text", a link to the note. No raw path shows.
- A4: with the helper off, one plain line: "The helper is off on your home server. Find shows what your notes say." No button.
- A5: a failed answer shows `EmptyState` "No answer this time", "The helper on your home server did not answer.", and a "Try again" button. The results stay.
- An answer with no cites, or with no lines to ask about, shows "Your notes do not say. Try other words, or add a note." An answer that cites a line not in the lines is never shown: it shows as failed.
- D2: when the results show a subject card, a "View timeline" row (`ClockCounterClockwiseIcon`, chevron, sub line = subject title) opens that subject's Timeline.
- Sent: `POST /api/ask/answer` `{ question, lines: [{ path, line }] }` gives `{ id }`. The app reads `GET /api/ask/answer?id=` every 2 s until `state` is `done` or `failed`. A 409 (busy) or any error shows as failed.

## Ask page (B1 to B6, C1, C2)

- Route `/ask`. Find and Brain each get an outlined "Ask" button with `SparkleIcon` in the `PageHeader` action slot.
- B1: `PageHeader` "Ask" with a back arrow. A `Panel` with a `TextArea` (3 rows, "Ask your brain a question"). A full-width "Ask" button, off while the box is empty.
- B2: a tap reads `GET /api/ask?q=` for the lines, then starts the answer as on Find. The button shows busy. Any question works, with or without "?".
- B3, B4, B5: the same answer part as Find (answer, no answer, failed).
- B6: helper off: `EmptyState` "The helper is off", "Turn it on at your home server to ask in plain words. Find still finds every note.", and an outlined "Go to Find" button.
- Find's search box placeholder becomes "Find notes and to-dos".

## Timeline (D1, D3, D6, D7)

- Route `/timeline/<subject path>`, built by `timelineHref(path)`. Data: `GET /api/changes?path=` gives `{ lines: [{ date, text, path, origin }], since, after }`.
- D1: a subject's note page shows a "View timeline" row under the subject card. Its sub line is "N new since you last wrote" when `after` is over 0.
- D3: `PageHeader` with the subject title as kicker, "Timeline" as title, a back arrow. Under it a chip: `Chip accent` "N new since you last wrote", or `Chip check` with `CheckIcon` "Nothing new since you last wrote".
- Lines group by month ("November 2026"), each month a `SectionHeader` with a count and a `List`. Each `ListRow`: line text (clamped), `longDate` as sub, origin word as end (You, Helper, File). A line above the owner's newest own line has the mark "New since you last wrote".
- D7: no lines: `EmptyState` "No notes or to-dos name Sam Okafor yet."
- The view reads the changes again each time the notes change, so a new line shows after sync.

## Not what I think now (D4, D5, D6)

- D4: a tap on a Timeline row opens a sheet: `SheetHead` with "You · Wed Nov 28" as context and the line as title. `MenuGroups` rows: "Not what I think now" (`PencilSimpleLineIcon`) and "View in <note title>" (`FileTextIcon`).
- D5: "Not what I think now" opens the add sheet in its note mode, with About what set to the subject and When set to today. "View in" opens the note.
- Sent: the add sheet's note mode as today (`saveNote` in `flows/create-flow.ts`, `POST /api/note-entry`). No new route. The old line stays.
- D6: the toast says "Added to <subject>" with Undo (`saveFlow`). After sync the new line is a You line, so the count reads "Nothing new since you last wrote".

## Timeline answer (Q10b)

- With the helper on, the Timeline shows an outlined "Get an answer" button under the header. A tap sends `POST /api/changes/answer` `{ path }`, then reads `GET /api/ask/answer?id=` every 2 s. It shows the answer in the same large-type part, without a "From your notes" list. Helper off: no button.

## Parts to reuse

`SearchInput`, `FindResults`, `SubjectCard`, `List`, `ListRow` (`mark`, `end`, `busy`, `clamp`), `SectionHeader`, `EmptyState`, `Button`, `Chip`, `PageHeader` (`kicker`, `action`, children), `Panel`, `TextArea`, `openSheet`, `SheetHead`, `MenuGroups`, `requestAdd`, `saveNote`, `typeLook`, `niceDate`, `longDate`, `noteHref`, `readQuestion` (`@shared/ask/question.ts`), `api` (`lib/sync/api.ts`).
