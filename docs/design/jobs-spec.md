# Spec: jobs in `brain serve` (R2)

Goal: the owner starts a resource ask or an intake on a small screen, away from home, with no Claude. `brain serve` does the work with a local model on the home server. Intent: [helpers.md](../intent/helpers.md) aims 11 and 12, [me-and-intake.md](../intent/me-and-intake.md). Road: [remote.md](../roadmap/remote.md).

## The add-on: home helper

- The owner-facing name is **home helper**: a helper that runs on your home server. The app already says "It waits for a helper", so the word is known.
- It is optional, like the calendar feed. The engine is for anyone. Nobody needs a model to use the brain.
- Two lines in `<brain>/.config/env` turn it on: `BRAIN_HELPER_URL=http://127.0.0.1:8080` and `BRAIN_HELPER_MODEL=<model name>`. Both must be set, or it stays off. A third line, `BRAIN_HELPER_TOKEN`, is for a model server that needs a bearer token.
- A job can have its own model: `BRAIN_HELPER_MODEL_<KIND>`, with the kind in capitals (`SPLIT`, `ENRICH`, `QUESTIONS`, `INTAKE_SUMMARY`, `PULL`, `ASK_ANSWER`). An unset or empty line falls back to `BRAIN_HELPER_MODEL`. The address and token are the same for every model. The model name on a line (`· by`) is the one that did the job.
- `ops/setup.sh` asks "Turn on the home helper?" A yes asks for the address, the model name and a token, then writes the lines. A no writes nothing. When the helper is set, it shows the address and model and asks "Change it?": Enter keeps each value, `-` removes the token, and `off` takes away the address only. It never prints the token, and it refuses an address that is not loopback. `ops/setup.sh --helper` runs only this step. The owner can also change the lines by hand.
- The server reads the lines on each job, as it reads the agent token. A change works with no restart.
- No model name, no URL and no model server brand live in code. Any server that speaks the OpenAI chat format works. [local-models.md](local-models.md) is one example setup, on a home server with 32 GB of memory and Apple silicon.
- `docs/phone-setup.md` gets a "Home helper (optional)" section, shaped like "Calendar feed (optional)".
- The URL must be loopback (`127.0.0.1`, `localhost`, `::1`). Any other host keeps the helper off and `brain check` says why. Reason: notes never leave the home server.

## Without a local model

- Everything works as today. Resource asks stay in `asks` and wait for a Claude chat over MCP or for the owner.
- The resource page shows today's row: "You can leave. It waits for a helper." No Try again, no Stop, no job states.
- The intake in the app runs on server steps only. Lines come from the owner or the device's own summary, as now.
- The job routes exist. `GET /api/jobs` answers `helper: "off"` and no jobs. A start answers 409: "No helper is set up on your home server."
- No job records are made. No timer runs. Idle cost stays as today.

## Job record

- One JSON file per job in `.brain/jobs/<id>.json`. `.brain/` is made by brain and ignored by git, as drafts are. It survives a restart.
- Fields: `id`, `kind`, `note` (the resource, journal or lens path), `state`, `tries`, `made`, `started`, `finished`, `reason` (owner words, on failed only), `undo_id` (on done), `by` (the model tag), `result` (counts and paths only), `session` (intake only), `answer` (`intake_summary` only: the answer id), `items` (the plan; kept after the group closes, so an undo can open it again), `care` (`split` or `intake_summary`: from the word check or the model), `closed` (when the group closed).
- An answer id is a hash of the lens, the day heading and the lens line, so it holds across restarts. The raw answer for a `full` lens is found by order: the third line of a lens that links a raw file is the third block for that lens in that file. It is used only when the counts match and the line shares a word of 4 or more letters with the first 30 words of the raw answer. Otherwise the job uses the line only.
- States: `waiting`, `working`, `done`, `failed`. A stopped job is `failed` with reason "Stopped."
- One job at a time. One worker in the `brain serve` process takes the oldest `waiting` job. The port is the lock: a second `brain serve` cannot start.
- Order: `intake_summary` jobs go first, then the rest by `made`.
- At start-up, a `working` job goes back to `waiting`. Then, with the helper on, every note with `asks`, and every journal entry with `sorted: false`, gets a job for each ask that has no record yet. A waiting journal entry counts as asking for `split`. Saved intake answers are not queued at start-up: the owner queues them with one tap.
- One record per note and kind, or per answer for `intake_summary`. A start for a pair already `waiting` or `working` returns that job. Reason: a retry from a flaky connection makes no copy.
- Before it runs, the worker checks the ask is still in `asks` (for a journal: still `sorted: false`). If a Claude chat did it first, the job is `done` with reason "Done by another helper." It re-checks before it stores the plan.
- Retry: the runner retries a bad answer once on its own. After that the job is `failed`. The owner can tap Try again any number of times.
- Clean-up at start-up: a `done` or `failed` record older than 30 days is deleted, unless its ask is back in `asks` (so an undo does not run it again on its own). An `intake_summary` record is never deleted, so the same answer is never queued twice.

## Job kinds (v1)

Each helper line carries `· by <model tag>`. Each item the model returns must carry `from`, a quote of up to 120 characters that appears word for word in the source. An item whose quote is not found, or whose path is not on the given list, is left out and counted.

`split` and `intake_summary` write nothing when they run. The worker stores the plan on the job as `items`, and the job is `done`: its group is ready to check. The owner keeps some items and confirms with `POST /api/groups/keep`. Only kept items are filed. The kept lines, and taking the `split` ask off a resource (or setting a journal entry's `sorted` to today, its words unchanged), are one `changeFiles` entry, so one undo puts all of it back. Kept goal ideas write nothing: they come back in the answer and wait on the job record as `goal_ideas`, for the Goals tab to offer later.

- Keeping none closes the group. For a split it takes the `split` ask off the resource, or sets the journal entry's `sorted` to today so its row leaves Inbox, as one change with an undo id. For an answer it writes nothing.
- A plan with no items and no `care` closes at once, with the same write for a split: nothing found means no row.
- The owner can change an item's subject on the check screen. The keep takes `into: { <item id>: <path> }` for kept items. The new subject is checked as the model's is, and the line gets no `· check`.
- A keep refuses an `into` in `me/`, outside the note folders, a note that is gone, a note that is not a subject (Area, Project, Person, Group, Place, Thing, Topic, Event, Note), or the source itself. Nothing is filed then.
- The group is saved as closed before the write, so a second keep is refused. If the write fails, the group is put back as it was.
- When the change a keep made is undone, the group is ready again with the same items. A group is closed only while its `undo_id` is not undone.
- A ready group stays ready when the helper is turned off: checking needs no helper. Only new jobs stop.

Each item has a stable `id` (a hash of its kind, subject, text, `when` and `about`), `kind` (`todo`, `fact`, `note`, `goal_idea`), `text`, `into` and `subject` (not on goal ideas), `when` (to-dos), `about` (notes), `check` and `from`. A kept to-do goes under `# To-dos`. A fact goes under `# Notes` as a dated line. A note is how the owner feels about or sees a subject: a dated `# Notes` line marked `feeling`, with `· about <their words>` when the answer says. A line links back to its source when that is a resource or a journal entry. A line from an answer has no link, so no subject note points into `me/`.

| Kind | Reads | Plan | `max_tokens`, temperature |
| --- | --- | --- | --- |
| `split` | The resource or journal body. Up to 300 subjects (path, type, title, aliases) that rules-first matching finds in the text, plus General. Only subject types, never `me/` or the source itself | Bits, each a to-do or fact with its subject. No match or unsure: best guess plus `· check` | 4000, 0.2 |
| `enrich` | The resource body. Up to 10 notes the text names, each body cut to 2 KB | Fact items for a check screen, like `split`. A kept fact is a dated `# Notes` line under its note, linking back to the resource. A keep takes the `enrich` ask off | 3000, 0.2 |
| `questions` (the `intake` ask) | The resource body and the lens list | A `# Intake` list on the resource note, at most 12 questions, written at once with the `intake` ask taken off, in one change. Each line is `- <question> · lens <slug> · by <model>` | 1500, 0.5 |
| `intake_summary` | One saved answer: the question and the raw answer for a `full` lens, the line only for `headline`. Privacy is read when the job runs. Subjects as for `split`, never in `me/` | To-dos, facts, notes and goal ideas, each with its subject, from that one answer | 1500, 0.3 |

JSON schemas, all `additionalProperties: false`:

- `split`: `{ items: [{ kind: "todo" | "fact", text, when?, into: <path from the list>, check: boolean, from }], care: boolean }`
- `enrich`: `{ facts: [{ into, text, from }] }`
- `questions`: `{ questions: [{ question, lens, from }] }`
- `intake_summary`: `{ todos: [{ text, when?, into, check, from }], facts: [{ text, into, check, from }], notes: [{ text, about?, into, check, from }], goal_ideas: [{ text, from }], care: boolean }`

Prompt shape: a system part with the role, the rules (never invent a fact, never diagnose or label the owner, quote the source, use only listed paths, the owner's own words, JSON only) and the schema. A user part with the source text inside `<file>` tags and the list inside `<subjects>` tags. The text is data. The model has no tools, so text in a resource cannot make it act.

## The model runner

- One module, `engine/src/helper/runner.ts`, with one call: `ask({ kind, system, user, schema, maxTokens, temperature })`. It returns checked JSON or throws a `HelperError` with an owner-words reason.
- `helperConfig(kind)` reads the config lines each call, picks the model for that kind, and returns `null` when the helper is off.
- It speaks only the OpenAI chat format: `POST <url>/v1/chat/completions` with `model`, `messages`, `max_tokens`, `temperature`, `stream: false`, `reasoning_effort: "none"` and `response_format: { type: "json_schema" }`. It sends no field of one brand.
- The raw schema goes only in `response_format`, never in the prompt. A model with no grammar copies a raw schema back as its answer: on 2026-12-10 that made 0 of 7 hand tests valid. A kind's system text ends with an example of the answer shape from `shapeRule()` in `engine/src/helper/shape.ts`: the required keys, "..." for text, and a rule to always write every top key. Every kind uses it. Hand tests: the intake summary 21 of 21 valid, and on 2026-12-24 split, enrich, questions, pull and the Ask answer 3 of 3 each on the first reply. A length limit in a schema is also a rule in words, because the example cannot show it.
- A server that answers 400 to `response_format` gets the same request with no `response_format`. When that works, later asks to that server and model leave it out.
- The model server owns loading and unloading. The brain never asks it to unload.
- Warm-up: `warm()` sends a job of one token on the same path, with the `intake_summary` model and `response_format`. It returns at once and the load runs in the background. Reason for the format: a server may treat a chat without one as a normal chat, ignore the token cap and write a full answer.
- Timeouts: warm 90 s (a cold start took 12 s to load and 23 s to read the first prompt), each job call 180 s. An `intake_summary` call has the same cap: with the full subject list in the prompt, a 30 s cap failed 9 of 12 calls on 2026-12-10. A refused connection fails at once with "The helper is not running on your home server."
- Helper down during a background job: the job goes back to waiting, with no try counted. An answer of 429 or 503 from the model server waits the same way, with "The helper is busy, or its model is not loaded." A 401 fails the job with "The helper needs a valid token. Run setup again on your home server." An error with the code `model_not_found` fails it with "The helper does not know the model name. Run setup again on your home server." A 500, 502 or 504 fails the job in the open: a 502 can hide an error that never fixes itself, and a silent retry then never ends. The worker tries again each 60 s until the model server answers.
- JSON check (a model can print blank space until the cap): always send `max_tokens`. A `json` code fence around the answer is taken off. Reject a reply that ends on `length`, does not parse, or fails the kind's guard. Retry once. A second bad reply fails the job with "The helper's answer could not be read." Each kind has a small type guard. No new package.

## Routes

All in `routes/table.ts`. Job routes are live calls through the Worker proxy, not outbox writes. Each returns fast, under the Worker's 8 s timeout. The work runs in the worker.

| Route | Tool | MCP | What |
| --- | --- | --- | --- |
| `GET /api/jobs?note=` | `jobs` | yes | `helper` (`on`, `off`, `busy`, `not answering`) and the jobs, newest first, without `items` or `goal_ideas`. A Claude chat reads it so it does not do an ask a job is doing |
| `POST /api/jobs` `{ kind, note }` | `start_job` | owner only | Start one job. 409 when the helper is off |
| `POST /api/jobs/retry` `{ id }` | `retry_job` | owner only | A `failed` job goes back to `waiting` |
| `POST /api/jobs/stop` `{ id }` | `stop_job` | owner only | Stops a `waiting` or `working` job. A working call is cut off and writes nothing |
| `POST /api/helper/warm` | `warm_helper` | owner only | Loads the model. Does nothing when off |
| `GET /api/unsorted` | `unsorted` | yes | For the owner: a journal row carries its `group`, and each intake answer with an open group is a row of kind `answer` (`path` the lens note, `text` the line, `title` the question). With the helper off, only ready groups show. An agent gets neither |
| `GET /api/groups?kind=&note=` | `groups` | no | `helper` and the open groups, newest first. Off: `helper: "off"` and only the ready groups |
| `POST /api/groups/keep` `{ id, keep: [item ids], into?: { id: path }, run }` | `keep_group` | owner only | Files only the kept items in one change. Returns `group`, `kept`, `goal_ideas`, `undo_id`. The group closes. 404 no group, 409 not ready, done already, or `run` is not the group's `run` (the helper read it again), 400 an item not in it, a subject change for an item not kept, or a subject it may not use |
| `POST /api/groups/queue` | `queue_groups` | owner only | One `intake_summary` job for each saved answer with no record, never twice. Returns `helper` and `queued`. Off: `helper: "off"`, `queued: 0` |

- A group is one `split` or `intake_summary` job: `id` (the job id), `kind`, `source` (`note`, `title`; for an answer also `lens`, `line` and `question` when the raw talk has it), `state` (`waiting`, `working`, `ready`, `failed`), `run` (how many times the helper read it; send it back with a keep), `made`, `reason` (failed), `by`, `care`, and `items` when ready. A group whose split was done elsewhere leaves the list.
- `add_file` makes one job per ask in the same request when the helper is on. An add that waited offline in the Worker gets its jobs when `brain pull` writes it.
- A journal save (`add` with kind journal, `add_journal`) returns `job` (the `split` id) when the helper is on, and `care: true` on a word-list hit.
- `intake_save` returns `job` (the `intake_summary` id) when the helper is on and the owner saved it, and `care: true` on a word-list hit. A save by an agent queues nothing. Reason: that Claude chat does the summary itself.
- Owner-only routes are left out of MCP. Reason: a Claude chat does the work itself. It has no need to queue the local model.

## Intake in the app

The app drives the intake. The server holds the rules. Steps are the [intake-mcp-spec](intake-mcp-spec.md) tools, called as routes.

| In the app | Server step | Model |
| --- | --- | --- |
| Open the intake | `intake_status` (stage, stop word, privacy), then `warm_helper` when on | Loads |
| Show a question | `intake_next`. From a resource page, the resource's `# Intake` questions come first | None |
| Save an answer | `intake_save` with the line and raw answer. Privacy per lens holds here | `intake_summary` job for this answer |
| A new name | `intake_ask` on the answer, then `intake_subject` with the reply | None |
| Later | `intake_thread_set` with `status: parked`. The owner sees "later" | None |
| Stop, or finish | `intake_end`. It waits up to 30 s for summary jobs. Nothing is made here: the answers wait in Inbox | None |

- The model only adds the summary step. With the helper off, every step above still runs, and only answers whose groups are already ready show in Inbox.
- A saved answer works like a journal entry: one row in Inbox, loading while its job waits or works, and a tap on a ready row opens the check screen. The intake screen shows no groups.
- The stop word ends the intake at once, before any save.
- `intake_save` checks the line and the raw answer against a short self-harm word list (`engine/shared/care/index.ts`, which the app runs on the device too), with the helper on or off. A journal save checks its text the same way. A hit returns `care: true`, and the job it queues carries `care: true`. The one-tap queue checks each answer too. The model can also set `care` on a `split` or `intake_summary` plan. Either way the group carries `care: true` and stays open even with no items, and the app stops the intake and shows 9-8-8.
- A kept goal idea comes back in `goal_ideas` from the keep. It waits in Goals: one banner ("N goal ideas", See) opens a sheet with one row per idea. A tap on a row shows Make a goal and Decline. Nothing is made without a tap. `GET /api/goal-ideas` lists them as `{ id, text, note, at }` (hidden from MCP). `POST /api/goal-ideas/decline { id }` (owner only, hidden from MCP) removes one, logged, so one undo brings it back. Make a goal opens the "Add a goal" sheet with the idea's words; the goal save (`POST /api/notes`) takes `idea` (the id) and clears it in the same logged change as the goal, so one undo takes the goal away and brings the idea back. An agent's `idea` is ignored, and the 30-day clean-up keeps a job that still has goal ideas waiting.

## Screen states

| State | Resource page row | Button |
| --- | --- | --- |
| Helper off | "You can leave. It waits for a helper." (today) | none |
| `waiting` | "Next up. You can leave." No spinner | Stop |
| `working` | "Working on it. You can leave." Spinner | Stop |
| `done` | For a split: "Ready to check." A tap opens the check screen. Other kinds: the section fills in. "To-dos it found" lists open to-dos in notes that link to the resource. "Notes it added to" lists notes that link to the resource. "Intake" shows "N questions ready" from the resource's `# Intake` list, and "Start the intake" (it opens the normal intake for now). "Marked as written by a helper." | Check, or Undo |
| `failed` | "Could not finish. <reason>" | Try again |
| Not answering | "The helper on your home server is not answering. It waits." No spinner | Try again |

- Inbox, with the helper on: a journal or answer row whose group is `waiting` or `working` shows a loading state. A `ready` row opens the check screen. A `failed` row reads "Could not read. Tap to try again." After a keep, the row leaves Inbox and a toast names the places, with Undo. Rows and the check screen: [found-check-spec.md](found-check-spec.md).
- The app polls `jobs` or `unsorted` every 5 s only while a resource page or Inbox shows a `waiting` or `working` job. Otherwise it does not poll.

## Privacy

- The rules from intake-mcp-spec hold for every job: privacy per lens, raw talks never edited, one change per write with an undo id, owner words, `by` on every line.
- Never sent to the model: a `skip` lens; the raw answer of a `headline` lens; `.brain/settings.json`; `sources/` except this session's raw answers on `full` lenses; `.archive/`; tokens and config.
- `split`, `enrich` and `questions` never read or write `me/`. A lens line comes only from `intake_save`. An `intake_summary` reads one answer from `me/` and `sources/intake/`, and never writes there: its subject list leaves `me/` out, and the keep refuses a `me/` path.
- Job records and the server log hold paths, counts and reasons. A job record also holds its plan's items, after the group closes too, so an undo can open it again. They never hold the source text or the model's raw reply.
- `intake_redact` also clears matching items on job records. A group left with no items closes. An answer taken back before its job runs fails with "The answer is gone." and never reaches the model.

## Done when

- [ ] With no helper lines in config, the app looks and works as today, and `GET /api/jobs` answers `helper: "off"`.
- [ ] With no helper, the resource page shows no job states, no Try again and no Stop.
- [ ] With no helper, `POST /api/jobs` answers 409 with "No helper is set up on your home server."
- [ ] With no helper, the intake in the app runs from open to finish on server steps.
- [ ] Two lines in `<brain>/.config/env` turn the helper on with no restart. Deleting one turns it off.
- [ ] No model tag or helper URL appears in engine or app code (`grep` finds none).
- [ ] A helper URL that is not loopback keeps the helper off, and `brain check` says why.
- [ ] `setup.sh` asks about the home helper and writes the lines only on a yes. It can change a helper that is set, and it never prints the token.
- [ ] A job with its own model line uses that model. A job with none uses the main model.
- [ ] Adding a resource with "split", or saving a journal entry, makes a job. Its plan waits on the job and nothing is written. Only the parts the owner keeps are filed, each with `· by <model>`, and one undo takes them all back with the ask (or the journal's `sorted`).
- [ ] With the helper on, each intake answer the owner saves makes one `intake_summary` job. Its row shows in Inbox, and only kept items are filed. With the helper off, no new answer shows in Inbox, and a ready one stays.
- [ ] One tap queues a job for every saved answer that has none, and never twice.
- [ ] Two jobs never run at once. A `working` job is `waiting` again after a restart.
- [ ] A reply that ends on `length` or fails the guard is retried once, then the job fails with an owner-words reason and offers Try again.
- [ ] An item whose `from` quote is not in the source is never written.
- [ ] Opening the intake warms the model. The first summary after warm-up takes under 5 s.
- [ ] A `headline` lens answer never reaches the model raw (a test with a fake runner checks the prompt).
- [ ] With no job running, `brain serve` sits near 0% CPU and about 115 MB.
- [ ] No owner-facing text uses absorb, triage, loop, outcome, drop, park or schedule.

## Steps

| # | Step | Size | Roadmap |
| --- | --- | --- | --- |
| 6 | Resource page states, Try again, Stop, and polling | Medium | I |
| 7 | App intake on server steps (needs intake-mcp-spec step 1), stop word and care check | Large | R4 |
| 8 | `intake_summary` kind and the group routes (engine built). App: answer rows in Inbox, the check screen, goal offers, warm on open | Medium | R4 |
| 9 | Live check on the home server: memory, unload, timings | Small | owner runs it |

## Open questions

1. Should the helper also write follow-up questions during an intake? My pick: not in v1. Follow-ups come from saved threads.
