# Track Q: Ask the brain

**Intent:** the owner asks a plain question and sees what the notes say, with a link to each line. They can see how a subject changed over time. They can add a note to a subject from its Timeline, and edit or delete a line there. See [find.md](../intent/find.md) and [brain.md](../intent/brain.md).

**Done when:**

- With no helper lines in config, a question typed in Find shows the subject card (when one matches) and up to 8 matching lines. Each line shows its date and links to its note and line. No model is called.
- `GET /api/ask` answers with `model: null` when the home helper is off.
- Every line in an ask result points to a note path and line that exist.
- With the home helper on, a question shows one short answer on the Generated card, always the second card in Find, then the notes it came from (title, date, line). No raw path shows.
- An answer that cites a line not in the result is never shown. A test with a fake runner checks this.
- A question (ends in "?" or starts with a question word) starts the answer by itself. Any other query never calls the model. A test checks both.
- The Ask page, from Find and Brain, takes any question and shows the same answer.
- The model writes nothing: no file change and no log entry.
- Lines from `me/`, `sources/`, `.archive/` and `.brain/` never reach the model. A test checks the prompt.
- With the helper off, busy or not answering, Find still shows the lines and one plain sentence. No error screen.
- A subject's Timeline (from a person's page and from Find) lists every dated line, newest first, grouped by month. Each line is marked You, Helper or File.
- The view says how many lines came after the last line the owner wrote.
- The Timeline plus adds one new dated line to Today and the subject. It is logged and has Undo. A row's sheet edits or deletes that one line.
- After that add, the count of lines after the owner's last line is 0.
- No stored field marks where a line came from. It is worked out from the line each time.
- With no question and no tap, `brain serve` stays near 0% CPU and about 115 MB. No timer and no new job.
- On a device, `embedQuery` returns a vector once the model is stored, so meaning search works offline.
- No owner-facing text uses a word from the banned list in [intent/README.md](../intent/README.md).

**Limits:** no paid AI. No background Claude runs. The model only reads lines the server picks and writes nothing. It never speaks first. It never invents a fact: no cited line, no claim. A live ask must return in under 8 s (the Worker limit), or the app polls.

**Now:** `GET /api/find` fuses word search (FTS5) and meaning (vectors from `brain index`, model `Snowflake/snowflake-arctic-embed-xs`) with `rank` in `engine/shared/search/rank.ts`. It returns `answer` (the top line, cut to 280 characters), hits and the subject card (`buildCard`, 3 history lines). `embedQuery` in `app/src/lib/search/embed-query.ts` returns null. The model runner is `ask()` in `engine/src/helper/runner.ts`. The owner gave the last Ask mock feedback on 2026-12-11 and every change is in the mocks (`ffb196b`, `394b512`). No owner review is left: build from the current mocks. Spec (matches the mocks): [ask-spec.md](../design/ask-spec.md). `q4a` landed (2026-12-11): `fromAsk`, `AskLine` and the `ask` words. The other 10 tasks need to be sent again: `q4b`, `q9a`, `q9b`, `q6a`, `q6b`, `q6c`, `q7`, `q10b`, `q12a`, `q12b`.

**Index:** no new index. Vectors for new lines come from `brain index` (daily). Until then a new line is found by words only. A stronger embedding model would force a rebuild and break device parity, so it waits ([local-models.md](../design/local-models.md)). The model loads on a tap and Ollama unloads it after 2 minutes, so the idle cost is zero.

| #    | Step                                                                                                                                                                                                                     | Size   | Needs |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ | ----- |
| Q4   | App: Find order is View timeline row, then the Generated card, then the results, when `isQuestion`. `AnswerRow` stays for plain searches                                                                                 | Medium | none  |
| Q6   | App: the Timeline (`GET /api/changes`), opened from a subject page and from Find. Months, You, Helper or File marks, the count after the owner's last line. `q6a` (data) is on `jelly/staging`. To send: `q6a-fix-tests` | Medium | none  |
| Q7   | App: the Timeline header plus adds a note to Today and the subject. A row's sheet has Edit and Delete only (spec D4). No new route                                                                                       | Small  | Q6    |
| Q9   | App: the Generated answer card, only when the helper is on and the query is a question. It starts by itself; no button. Polls every 2 s. A failure leaves the results                                                    | Small  | Q4    |
| Q10b | App: the Timeline shows the `POST /api/changes/answer` summary on a tap, only when the helper is on                                                                                                                      | Small  | Q6    |
| Q12  | App: the Ask chat page, opened from Find and Brain (button off when the helper is off). Composer in the middle, then docked at the bottom                                                                                | Small  | Q9    |
