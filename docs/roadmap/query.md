# Track Q: Ask the brain

**Intent:** the owner asks a plain question and sees what the notes say, with a link to each line. They can see how a subject changed over time. They can say "that is not what I think now" and fix it. See [find.md](../intent/find.md) and [brain.md](../intent/brain.md).

**Done when:**

- With no helper lines in config, a question typed in Find shows the subject card (when one matches) and up to 8 matching lines. Each line shows its date and links to its note and line. No model is called.
- `GET /api/ask` answers with `model: null` when the home helper is off.
- Every line in an ask result points to a note path and line that exist.
- With the home helper on, a tap on "Get an answer" shows one short answer. Each claim in it links to a line from the result.
- An answer that cites a line not in the result is never shown. A test with a fake runner checks this.
- Typing a question never calls the model. Only the tap does. A test checks that the runner is not called.
- The model writes nothing: no file change and no log entry.
- Lines from `me/`, `sources/`, `.archive/` and `.brain/` never reach the model. A test checks the prompt.
- With the helper off, busy or not answering, Find still shows the lines and one plain sentence. No error screen.
- A subject's "What changed" view lists every dated line, newest first, grouped by month. Each line is marked You, Helper or File.
- The view says how many lines came after the last line the owner wrote.
- "Not what I think now" on a line adds one new dated line on that subject. It is logged, has Undo, and leaves the old line in place.
- After that add, the count of lines after the owner's last line is 0.
- No stored field marks where a line came from. It is worked out from the line each time.
- With no question and no tap, `brain serve` stays near 0% CPU and about 115 MB. No timer and no new job.
- On a device, `embedQuery` returns a vector once the model is stored, so meaning search works offline.
- No owner-facing text uses a word from the banned list in [intent/README.md](../intent/README.md).

**Limits:** no paid AI. No background Claude runs. The model only reads lines the server picks and writes nothing. It never speaks first. It never invents a fact: no cited line, no claim. A live ask must return in under 8 s (the Worker limit), or the app polls.

**Now:** `GET /api/find` fuses word search (FTS5) and meaning (vectors from `brain index`, model `Snowflake/snowflake-arctic-embed-xs`) with `rank` in `engine/shared/search/rank.ts`. It returns `answer` (the top line, cut to 280 characters), hits and the subject card (`buildCard`, 3 history lines). `embedQuery` in `app/src/lib/search/embed-query.ts` returns null. The model runner is `ask()` in `engine/src/helper/runner.ts`.

| # | Step | Size | Needs |
| --- | --- | --- | --- |
| Q1 | `engine/shared/ask/question.ts`: `readQuestion(q)` returns `{ isQuestion, kind, terms }` by rules, English, no model. `findRoute` in `routes/reads.ts` searches on `terms` | Small | none |
| Q2 | `engine/shared/ask/digest.ts`: `buildDigest(hits, card)` keeps up to 8 dated lines, newest first, each with `path`, `line`, `date`, `origin`. Route `GET /api/ask?q=` (tool `ask`, MCP yes) in new `routes/ask.ts`, row in `routes/table.ts`. Returns `{ question, card?, lines, model: null }` | Medium | Q1 |
| Q3 | `design-mock`: the Ask block in Find, the "What changed" view, the "Not what I think now" sheet, helper off and on | Medium | owner checks the mock |
| Q4 | App: `app/src/screens/find/ask-block.tsx` shows the digest when `isQuestion`. It takes the Find part of U2. `AnswerRow` stays for plain searches | Medium | Q2, Q3 |
| Q5 | `engine/shared/ask/changes.ts`: `buildChanges(history)` and `originOf(line)` (a `· by <model>` tail is Helper, a link into `sources/` is File, else You). Route `GET /api/changes?path=` uses `cardHistory` from `engine/src/reports/card-parts.ts` with no slice. Returns `{ lines, since, after }` | Medium | none |
| Q6 | App: the "What changed" view, opened from a subject page and from the Ask block. Months, origin marks, the count after the owner's last line | Medium | Q3, Q5 |
| Q7 | App: "Not what I think now" opens the add sheet with About what set to the subject and When set to today. It adds a new dated line and the old line stays (owner said yes). It saves through `POST /api/add`. No new route | Small | Q6 |
| Q8 | `engine/src/helper/ask.ts`: `answerQuestion(root, lines)` calls `ask()` with `{ answer, cites }`, `think: false`, temperature 0.2. A guard rejects any cite not in `lines`. `POST /api/ask/answer` (owner only, hidden from MCP) starts it. `GET /api/ask/answer?id=` reads it from one in-memory slot. Busy when a job works. Needs `keep_alive` "2m" | Medium | Q2 |
| Q9 | App: the "Get an answer" button under the digest, shown only when the helper is on. A model answer runs only on a tap on "Get an answer" (owner said yes). Polls every 2 s while working. A failure leaves the digest | Small | Q4, Q8 |
| Q10 | A short model summary of "What changed", same guard, from the Q5 lines only. `POST /api/changes/answer` | Medium | Q6, Q8 |
| Q11 | Meaning search on a device (S6 moves here). Real `embedQuery` with Transformers.js, same model and query prefix as the server. Move the prefix from `engine/src/core/embed.ts` to `engine/shared/search/` | Medium | none |

**Index:** no new index. Vectors for new lines come from `brain index` (daily). Until then a new line is found by words only. A stronger embedding model would force a rebuild and break device parity, so it waits ([local-models.md](../design/local-models.md)). The model loads on a tap and Ollama unloads it after 2 minutes, so the idle cost is zero.

**Moves:** S6 moves here as Q11. U2 keeps the Brain tab and Settings, and its Find part moves to Q4.
