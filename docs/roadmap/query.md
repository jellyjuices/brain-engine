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

**Now:** `GET /api/find` fuses word search (FTS5) and meaning (vectors from `brain index`, model `Snowflake/snowflake-arctic-embed-xs`) with `rank` in `engine/shared/search/rank.ts`. It returns `answer` (the top line, cut to 280 characters), hits and the subject card (`buildCard`, 3 history lines). `embedQuery` in `app/src/lib/search/embed-query.ts` returns null. The model runner is `ask()` in `engine/src/helper/runner.ts`. Spec: [ask-spec.md](../design/ask-spec.md). Every app step is on `main`: the answer in Find (`screens/find/find-answer.tsx`), the Timeline with add, edit, delete and its short answer (`screens/timeline/`, `flows/timeline-flow.ts`) and the Ask page (`screens/ask/`). Nobody has looked at them on a real screen yet.

**Index:** no new index. Vectors for new lines come from `brain index` (daily). Until then a new line is found by words only. A stronger embedding model would force a rebuild and break device parity, so it waits ([local-models.md](../design/local-models.md)). The model loads on a tap and Ollama unloads it after 2 minutes, so the idle cost is zero.

**Agents (2027-01-02):** on branch `claude/practical-mendel-r8x3us`, not in `main` yet. An agent's `ask` gives plain text from `askText()` in `engine/src/helper/ask-text.ts`: the words of the question that no line holds, then the lines that hold its words, then lines from notes it does not name, then other lines. An agent's `find` gives `note`, `top_line` and a `by` on each hit (name, words or meaning), 8 hits by default. The app's shapes did not change. Tests: `engine/test/ask-text.test.ts`.

**Steps:** none open. The owner tests Ask on a device (owner, 2026-12-24). The owner tests `ask` from a Claude chat and from a local model app after the branch merges.

**Tool groups (owner, 2027-01-02):** the owner said yes to a short first tool list with the other tools in groups. Built on the same branch, not in `main` yet. `tools/list` gives 8 first tools (`FIRST` in `engine/src/interface/mcp/groups.ts`) plus `more_tools` and `use_tool`. The 7 groups are search, todos, notes, sort, goals, intake and server. `/mcp?tools=intake,goals` starts with those groups, and `/mcp?tools=all` gives every tool. Tests: `engine/test/mcp-groups.test.ts`. Not built: a place in Settings that shows these addresses. Intent: [helpers.md](../intent/helpers.md).

**Ideas, not picked:** the same word check in the home helper's answer prompt (`engine/src/helper/answer.ts`), after a test with a real local model.
