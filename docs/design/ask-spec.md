# Ask spec

Built from the Mocks/Ask stories after the owner's last feedback round (2026-12-11, commits `ad86594`, `2afc9b2`, `ffb196b`, `394b512`): `app/src/mocks/ask.stories.tsx` and the `ask-mock-*` files. The mocks were deleted on 2026-12-14; git keeps them at commit `0b9b6a85`. When this file and the mocks disagree, the mocks win. Track Q steps Q4, Q9, Q12, Q6, Q7 and Q10b. All words live in `app/src/content/ask.ts` as `copy.ask` (the mock words were in `ask-mock-words.ts`).

## Helper on or off

- The app reads `GET /api/jobs`. The helper is on only when `helper` is `"on"`. Both `"off"` and `"not answering"` count as off.
- The model runs by itself only for a Find query that is a question, or on a send in Ask. A plain word search never calls it.

## Find (A1 to A6, C1, D2)

- A question is text that ends in "?" or starts with a question word (who, what, when, where, why, how, which, is, are, do, does, did, can, should, will). Use `readQuestion(q).isQuestion` from `@shared/ask/question.ts`, and make it match this list.
- A1 plain search: not a question. It reads `GET /api/card?q=` as today. No answer, no button. There is no "Get an answer" button anywhere in Find.
- Order of the results, always: (1) the "View timeline" row when the results have a subject card, (2) the Generated answer card, (3) the other results. The Generated card is always the second card. With no subject card it is the first.
- D2: the "View timeline" row: `ListRow` with `ClockCounterClockwiseIcon` on the `person` shape in the default accent background, sub line = subject title, chevron. It opens that subject's Timeline.
- A2, A6: with the helper on and a question, the answer starts by itself once the ask lines are in (`GET /api/ask?q=`). A busy row shows "Finding the answer in your notes".
- A3: the answer is a card on `--background-accent-soft`, with a `SparkleIcon` and the label "Generated" in accent text at the top, then the answer in large type. Under it, "From your notes" with a count and one row per cited line: kind icon, note title, "Nov 28 · line text", a link to the note. No raw path shows.
- A4: with the helper off, one plain line in place of the card: "The helper is off on your home server. Find shows what your notes say." The Ask button in the header is disabled.
- A5: a failed answer shows `EmptyState` (small) "No answer this time", "The helper on your home server did not answer.", and an outlined "Try again" button. The results stay.
- An answer with no cites, or with no lines to ask about, shows "Your notes do not say. Try other words, or add a note." in large secondary type. An answer that cites a line not in the lines shows as failed.
- What the helper reads (`engine/src/helper/ask-lines.ts`, at most 60 lines, in this order): (1) the fields (birthday, full name, description and so on) and the best lines of each subject the question names, also in a loose spelling such as "aidans"; (2) every birthday, when the question is about a birthday and names no person; (3) the lines of any note that hold the words of the question; (4) the lines near each search hit. A line needs no date. Each line goes with its note title and heading. Lines from `me/` and `.archive/` never go to the helper.
- A source row with no date shows only the line text.
- C1: Find's `PageHeader` has an outlined small "Ask" button with `SparkleIcon` in the action slot. Disabled when the helper is off. The search box placeholder is "Find notes and to-dos".
- Sent: `POST /api/ask/answer` `{ question, lines: [{ path, line }] }` gives `{ id }`. The app reads `GET /api/ask/answer?id=` every 2 s until `state` is `done` or `failed`. It waits up to 190 s, because the home server gives a helper that must wake up 180 s. 3 missed reads in a row, a 409 (busy) or any other error shows as failed.

## Ask page (B1 to B6, C2)

- Route `/ask`. Find (C1) and Brain (C2) each have the "Ask" button. `PageHeader` "Ask" with a back arrow.
- Ask is a chat. B1: with no question yet, the composer sits in the middle of the screen. The composer: a bordered box on `--background-secondary` with a `TextArea` (2 rows, "Ask your brain a question") and a primary `IconButton` with `ArrowUpIcon` ("Ask"), off while the box is empty or busy. Enter sends, Shift+Enter makes a new line.
- B2: on the first send the composer moves to the bottom with a view transition (`view-transition-name: ask-composer`) and stays docked there. Each question shows as a right-aligned bubble on `--background-secondary`, with its answer under it. A new question goes under the last one.
- B3, B4, B5: the same answer part as Find (Generated card, no answer, failed). Any question works, with or without "?".
- B6: if the helper goes off while Ask is open, the app goes back to Find and shows an error toast "The helper is off". There is no helper-off screen in Ask.

## Timeline (D1, D3, D5, D6, D7)

- Route `/timeline/<subject path>`, built by `timelineHref(path)`. Data: `GET /api/changes?path=` gives `{ lines: [{ date, text, path, origin }], since, after }`.
- D1: a subject's note page shows a "View timeline" row under the subject card, the same row as D2.
- D3: `PageHeader` with the subject title as kicker, "Timeline" as title, a back arrow, and a secondary `IconButton` with `PlusIcon` (label "Add to Today and <subject>") in the action slot. Under it a chip: `Chip accent` "N new since you last wrote", or `Chip check` with `CheckIcon` "Nothing new since you last wrote". No chip when there are no lines.
- Lines group by month ("November 2026"), each month a `SectionHeader` with a count and a `List`. Each `ListRow`: line text (clamped), `longDate` as sub, origin word as end (You, Helper, File). A line above the owner's newest own line has the mark "New since you last wrote".
- D5: the plus opens the add sheet in its note mode, with About what set to the subject and When set to today. Sent as today (`saveNote` in `flows/create-flow.ts`, `POST /api/note-entry`). No new route.
- D6: the toast says "Added to Today and <subject>" with Undo. The new line shows at the top as a You line, so the chip reads "Nothing new since you last wrote".
- D7: no lines: `EmptyState` "No notes or to-dos name Sam Okafor yet."
- The view reads the changes again each time the notes change, so a new line shows after sync.

## Edit or delete a line (D4)

- A tap on a Timeline row opens a `Sheet` in the note options pattern: `SheetHead` with the line as title, then `MenuGroups` with two groups: "Edit" (`PencilSimpleIcon`) and "Delete" (`TrashIcon`, danger). No accent divider and no other rows.
- Edit opens the add sheet in note mode with the line text in the box. Save replaces that line in its note: read the note (`GET /api/notes/<path>`), swap the one line, and save with `PUT /api/notes/<path>` and the hash it was read at. No new route. The toast says "Edited".
- Delete removes the line with `queueDeleteLine` (`POST /api/delete-line`). If the route refuses a line that is not a filed fact or feeling, Q7 widens it to any dated line. The toast says "Deleted" with Undo.

## Timeline answer (Q10b)

- With the helper on, the Timeline shows the same Generated card under the header on a tap of an outlined "Get an answer" button. It sends `POST /api/changes/answer` `{ path }`, then reads `GET /api/ask/answer?id=` every 2 s. No "From your notes" list. Helper off: no button.

## Parts to reuse

`SearchInput`, `FindResults`, `RecentChips`, `SubjectCard`, `List`, `ListRow` (`shape`, `mark`, `end`, `busy`, `clamp`), `SectionHeader`, `EmptyState`, `Button`, `IconButton`, `Chip`, `PageHeader` (`kicker`, `action`, `onBack`, children), `TextArea`, `Sheet`, `SheetHead`, `MenuGroups`, `toast`, `requestAdd`, `saveNote`, `queueDeleteLine`, `typeLook`, `niceDate`, `longDate`, `noteHref`, `readQuestion`, `api` (`lib/sync/api.ts`).
