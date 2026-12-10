# Track Q: Ask the brain

**Intent:** the owner asks a plain question and sees what the notes say, with a link to each line. They can see how a subject changed over time. They can say "that is not what I think now" and fix it. See [find.md](../intent/find.md) and [brain.md](../intent/brain.md).

**Done when:**

- With no helper lines in config, a question typed in Find shows the subject card (when one matches) and up to 8 matching lines. Each line shows its date and links to its note and line. No model is called.
- `GET /api/ask` answers with `model: null` when the home helper is off.
- Every line in an ask result points to a note path and line that exist.
- With the home helper on, a tap on "Get an answer" shows one short answer in large type under the results, then the notes it came from (title, date, line). No raw path shows.
- An answer that cites a line not in the result is never shown. A test with a fake runner checks this.
- A query that ends in "?" starts the answer by itself. Any other query never calls the model. A test checks both.
- The Ask page, from Find and Brain, takes any question and shows the same answer.
- The model writes nothing: no file change and no log entry.
- Lines from `me/`, `sources/`, `.archive/` and `.brain/` never reach the model. A test checks the prompt.
- With the helper off, busy or not answering, Find still shows the lines and one plain sentence. No error screen.
- A subject's Timeline (from a person's page and from Find) lists every dated line, newest first, grouped by month. Each line is marked You, Helper or File.
- The view says how many lines came after the last line the owner wrote.
- "Not what I think now" on a line adds one new dated line on that subject. It is logged, has Undo, and leaves the old line in place.
- After that add, the count of lines after the owner's last line is 0.
- No stored field marks where a line came from. It is worked out from the line each time.
- With no question and no tap, `brain serve` stays near 0% CPU and about 115 MB. No timer and no new job.
- On a device, `embedQuery` returns a vector once the model is stored, so meaning search works offline.
- No owner-facing text uses a word from the banned list in [intent/README.md](../intent/README.md).

**Limits:** no paid AI. No background Claude runs. The model only reads lines the server picks and writes nothing. It never speaks first. It never invents a fact: no cited line, no claim. A live ask must return in under 8 s (the Worker limit), or the app polls.

**Now:** `GET /api/find` fuses word search (FTS5) and meaning (vectors from `brain index`, model `Snowflake/snowflake-arctic-embed-xs`) with `rank` in `engine/shared/search/rank.ts`. It returns `answer` (the top line, cut to 280 characters), hits and the subject card (`buildCard`, 3 history lines). `embedQuery` in `app/src/lib/search/embed-query.ts` returns null. The model runner is `ask()` in `engine/src/helper/runner.ts`.

**Index:** no new index. Vectors for new lines come from `brain index` (daily). Until then a new line is found by words only. A stronger embedding model would force a rebuild and break device parity, so it waits ([local-models.md](../design/local-models.md)). The model loads on a tap and Ollama unloads it after 2 minutes, so the idle cost is zero.

| #   | Step                                                                                                                                                                                                           | Size   | Needs        |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------------ |
| Q3  | `design-mock` round 2 (Mocks/Ask): Find as quick search first, the answer under the results, the Ask page, the Timeline, the "Not what I think now" sheet, helper off and on                                   | Medium | owner task N |
| Q4  | App: Find shows the `GET /api/ask` digest under the results when `isQuestion`. `AnswerRow` stays for plain searches                                                                                            | Medium | Q3           |
| Q6  | App: the Timeline (`GET /api/changes`), opened from a subject page and from Find. Months, You, Helper or File marks, the count after the owner's last line                                                     | Medium | Q3           |
| Q7  | App: "Not what I think now" opens the add sheet with About what set to the subject and When set to today. It adds a new dated line and the old line stays. It saves through `POST /api/add`. No new route      | Small  | Q6           |
| Q9  | App: "Get an answer" under the results, shown only when the helper is on. A query that ends in "?" starts it by itself; any other query runs it only on the tap. Polls every 2 s. A failure leaves the results | Small  | Q4           |
| Q10a | Engine: `POST /api/changes/answer` starts a short model summary of one subject's changes lines, through the `/api/ask/answer` slot and guard. `GET /api/ask/answer` reads it | Medium | none         |
| Q10b | App: the Timeline shows the Q10a summary on a tap, only when the helper is on                                                                                                                                 | Small  | Q6, Q10a     |
| Q12 | App: the Ask page, opened from Find and Brain, takes any question and shows the same answer as Q9                                                                                                              | Small  | Q9           |
