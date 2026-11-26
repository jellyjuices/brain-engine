# Roadmap

Updated 2026-11-26. This lists what is left to build, and how we know each part is done. The intent for every part is in [docs/intent/](../intent/README.md). When this file and the intent disagree, the intent wins.

## How this file works

Work is split into tracks. Each track has five parts:

- **Intent**: why the track exists, with a link to its intent doc.
- **Done when**: plain checks. Each line is true or false. A reviewer agent can check it against the code or the app. No line like "feels good".
- **Limits**: what must stay true while the work goes on.
- **Now**: what is built today.
- **Steps**: open tasks, with size and what each needs.

A track is done when every "Done when" line is true. Then delete the track. Git keeps the history.

The "Done when" lists work like the rubrics in [Anthropic's guide to defining done for agents](https://platform.claude.com/docs/en/managed-agents/define-outcomes): each line is one clear check, scored on its own.

- **To brief a subagent**: give it the step, the track's intent and its "Done when" lines.
- **To check the work**: give `web-reviewer` or `engine-reviewer` the same lines. The reviewer works in its own context, so it checks the work and not the reasoning.

## How to work here

- Work in the main checkout, on `main`. Commit by path. Never push. The owner pushes.
- No worktrees, unless two agents write the same files at the same time.
- `brain serve` and the jobs run from this checkout on the home server. Keep the gates passing between commits.
- After a change to the server, restart it: `launchctl kickstart -k gui/$(id -u)/com.brain.serve`.
- The owner checks screens by using the app while building. A visual check is not a blocker.
- The owner approves every structure, tech and design change.
- Agent sizes: Small and Medium on Sonnet, Large on Opus at medium effort.
- When a new feature breaks an old test on purpose, build the feature first. Skip the old test and add it to E5.

## Checks

| Where | Command |
| --- | --- |
| Everything | `npm run gates` at the root |
| Engine only | `npm run test:engine`, `npm run check` |
| App only | `npm run typecheck`, `npm run test:app`, `npm run build` |
| Notes | `brain check` |

## For the owner

| # | Task | Notes |
| --- | --- | --- |
| | Nothing waits on the owner | |

## Next, in order

1. S4. 2. P7, one editor. 3. P8, goal page fixes. 4. S2. 5. R3. 6. R2c. 7. P6. 8. R4. 9. U1 to U4, then E, then R1 when the owner says go. 10. U6, goals rethought, last. 11. V2.

## V2

Features the brain does not need yet. Start them only after every step above.

| # | Feature | Notes |
| --- | --- | --- |
| V1 | The home helper adds the bits of a journal entry about a choice to that decision's note, as a Decisions group on the check screen ([helpers.md](../intent/helpers.md) aim 2) | Needs the decision page (U1) |

## Track P: Polish and UX safety

**Intent:** the owner trusts the app on a low-energy day. Calm on the eyes, one way to do each thing, every add shows where it went and offers a fix. See [README](../intent/README.md) constraints 1, 2 and 8.

**Done when:**

- A to-do row matches the container it sits on, on every screen.
- The Add panel's subject chips show only a named subject or a sure guess. A half-typed word never shows a chip.
- The format buttons are ghost at rest. A button shows the pressed look while its format is on.
- Every app write (add, done, move, delete, edit) shows where it went, with Undo. Undo also works on a write still in the offline queue.
- No write loses data without a confirm or an Undo.
- Every screen has a loading, empty, error and offline state, in owner words.
- The manual list in [add-panel-behaviours.md](../design/add-panel-behaviours.md) holds after each style change.

**Limits:** design tokens only. Shared parts from `app/src/components/`. Owner words only.

**Now:** the first three "Done when" lines are true in code. To-do rows take `surface` from every caller. Subject chips need a whole name of 3+ letters or a sure guess, and skip the word still being typed. Format buttons are ghost at rest and pressed while on. The owner has not yet checked them on a small screen. Data loss fixes are in: keeping the server's version of a note asks first; inbox delete and note edit have Undo that also restores the device's copy; an offline write keeps Undo. `saveFlow` shows Undo only when the server returns an undo id, or while the write is queued. Every toast names where the change went. Every screen that reads data has loading, empty, error and offline states through one `EmptyState` part. A sent to-do shows in Inbox at once, with "Sending" or "Waiting for a signal" until the server has it. A refused change stays on the device under "Unable to sync notes", with Delete, Try again and Force push (`/api/force-push`). Ticking a goal target uses `/api/cross-off`, with Undo.

| # | Step | Size | Needs |
| --- | --- | --- | --- |
| P5 | Visual sweep: the owner lists what looks off on a small screen, and agents fix it with `build-ui` | Small each | owner list |
| P7 | One editor: the note page editor gets the tools the Add panel boxes have, such as Bold, Italic, List and Cmd+Enter, from shared parts. Each keeps only the differences its job needs. List the gaps in a spec first | Medium | `design-mock` first |
| P8 | Goal page: remove the "Soon" line, make every field editable, add details, and tick off a goal's to-dos from its page | Medium | none |
| P6 | Stacking toasts: when several show at once, they stack as one pile, newest in front, and open out on a tap. Each keeps its own Undo until it times out | Medium | `design-mock` first |

## Track S: Sorting

**Intent:** sorting happens for the owner, and they can see and fix it. See [helpers.md](../intent/helpers.md).

**Done when:**

- No add files itself, however sure the guess. It files only when the owner taps a suggested subject.
- An add with no tap waits in Inbox. Its row shows when it has a guess. A tap on the row opens the sort sheet with the guess first, and a tap on the guess files it.
- The owner can clear all of Inbox in one go, row after row, with no trip back to the list between rows.
- A filed line can be moved to another subject or re-tagged from the app. The move is logged and can be undone.
- After the owner moves a line, the next add with the same words goes to the new subject.
- A hand-run check on the real brain gives a hit rate, and the number is written here.

**Limits:** no AI needed to sort. A sort writes one log entry. An unsure filing carries `· check`.

**Now:** the shared core is in `engine/shared/sort/`: named subjects first, then the nearest subject by words. The app sends every add with `hold`, and `brain pull` holds every relay add too, so all device adds wait in Inbox. The Inbox banner opens the `inbox` screen, one sheet per row. The engine has `GET /api/sorted`, `POST /api/move-line` and `POST /api/retag`, logged and undoable; the app does not use them yet. A move teaches the sorter: `moveLine` writes a lesson to `.sort-learned` in the brain folder, in the same logged change, and `guessFor` in `engine/src/sort/guess.ts` returns it as `how: "learned"`. The app still guesses on the device and does not read the lessons, so the "next add" line is not yet true on screen.

| # | Step | Size | Needs |
| --- | --- | --- | --- |
| S2 | Inbox: clear all in one go and resume where left. Keep the tap on the row, then the tap on the guess | Medium | `design-mock` first |
| S8 | App: Move and change tag on a filed line, from a note page and from the toast after a sort | Medium | S2 design |
| S4 | Re-guess captures already in Inbox on the server with `guessFor`, so each row shows a fresh guess, learned moves included. Add `"learned"` to `homeGuesses` in `app/src/lib/notes/home-guess.ts` | Small | none |
| S5 | Hit-rate check on the real brain | Small | owner runs it |
| S6 | Meaning search on a device, once `embedQuery` is real | Medium | none |
| S7 | Shared core: raise `MIN_NAME` in `engine/shared/sort/names.ts` from 2 to 3, to match the app chips | Small | owner yes |

## Track R: Remote work and the local model add-on

**Intent:** the owner runs an intake or a long job on the home server from any device, from anywhere, without Claude. The engine is for anyone, so every part works with no AI. A local model is an add-on, like the calendar. See [system.md](../intent/system.md) and [me-and-intake.md](../intent/me-and-intake.md).

**The gap:** MCP helps only when a Claude chat drives it, so it cannot meet this intent alone. It stays as a thin door for agents. Each route is already a tool, so it costs almost nothing to keep.

**Road (owner said yes, 2026-11-20):** jobs inside `brain serve`. This owner's setup: Apple M6, 32 GB, `qwen3.6:35b-mlx` on Ollama ([local-models.md](../design/local-models.md)).

- A job is a note's ask (`split`, `enrich`, `intake`) or a new kind, such as a sort sweep. File asks already store this.
- With the add-on on, `brain serve` works through jobs one at a time. Every write carries `generated`, is logged and can be undone.
- With it off, asks wait for a Claude chat or the owner, as today.
- The app shows each job: waiting, working, done or failed.
- The app runs the intake itself on server steps. The model only adds the summary step when it is on.

**Done when:**

- With no model set up, every screen works and none shows a control that cannot run.
- The add-on turns on and off by config only. No model name or address in code.
- Away from home, the owner starts an intake on a device, answers questions, and sees the notes and to-dos it made. No Claude.
- With the add-on on, a journal entry shows in Inbox with a loading state while it is split. A tap on the done row opens a check screen. Only the bits the owner keeps are filed, each marked `· by <model>`. Nothing from a split files itself.
- The app shows each job's state. A failed job says why and offers to try again.
- A job never runs twice at once, and it survives a restart of `brain serve`.
- The tunnel check passes: the token works from outside, the rate limit answers 429, a revoked token stops at once.
- With no job running, `brain serve` stays near today's idle cost (0% CPU, about 115 MB).

**Limits:** no paid AI. No background Claude runs. Privacy rules enforced in the server. A helper never speaks first.

**Now:** 27 MCP tools at `/mcp`, tools only, agent token, rate limit. The intake runs as `brain intake` and `brain thread` in a Claude chat. The design is in [jobs-spec.md](../design/jobs-spec.md), with the owner's picks: a split waits on a check screen (R2b), no follow-up questions in v1, jobs run at once, goal ideas at the end. Spec steps 1 and 2 are built in `engine/src/helper/`: config (off unless `BRAIN_HELPER_URL` and `BRAIN_HELPER_MODEL` are set, loopback only), the runner (OpenAI-compatible `/v1`, which honours `keep_alive` and `think: false`), the job store, one worker, and the job routes. The `split` kind works. A kind returns a plan, and the worker writes it in one change only if the job was not stopped. Each helper line carries `· by <model>`, and an owner's note is never marked whole as `generated`. `setup.sh` asks about the home helper once, `docs/phone-setup.md` has its section, and `brain check` says why a non-loopback address keeps it off. A split and a saved intake answer wait as a group until the owner checks it: `GET /api/groups`, `POST /api/groups/keep` (one change, with Undo) and `POST /api/groups/queue` for older answers. A kept goal idea is stored as `goal_ideas` on the closed job. In the app, Inbox shows a row for each journal entry and intake answer in every state, and a ready row opens the check screen at `/check/<id>` ([found-check-spec.md](../design/found-check-spec.md)).

| # | Step | Size | Needs |
| --- | --- | --- | --- |
| R1 | Tunnel check from outside | Small | owner says go |
| R2c | Goals tab: a kept goal idea waits there for the owner's yes, then becomes a goal. Today it is only stored on the closed job | Medium | `design-mock` first |
| R3 | Home helper job kinds `enrich` and `questions`, as plans in `KINDS` in `helper/worker.ts`. Reuse `keepQuoted` and the per-line `· by` mark from `split`. Spec step 4 | Medium | none |
| R3c | A model per job: a small model kept loaded for quick jobs, the large one loaded on demand for split and enrich. Config lines, not code | Small | owner yes |
| R4 | Intake in the app, on server steps, plus file page job states. Steps 6 to 8 of [jobs-spec.md](../design/jobs-spec.md). A file page uses the same reading words as its Inbox row | Large | R3 |
| R5 | Remove `brain intake` and `brain thread`. Update `AGENTS.md`, `brain-cli.md`, CLI help; run `brain migrate` | Small | R4 |
| R6 | Start the server on demand (optional) | Medium | owner wants it |

## Track U: Screens left

**Intent:** each tab does what its intent doc says. See the areas table in the [README](../intent/README.md).

**Done when:**

- Each area in the README has a screen that meets its intent doc.
- No route points at an old screen, and the old screens are gone.
- A draft typed on a device survives a closed app and a lost signal.

| # | Step | Size | Needs |
| --- | --- | --- | --- |
| U1 | Page, decision page, Connections | Large | none |
| U2 | Find with the answer card, Brain tab, Settings | Medium | none |
| U3 | Saved own views and the Edit view sheet | Medium | an API for saved views |
| U4 | Drafts kept on the device, synced with `save_draft` | Small | none |
| U6 | Goals rethought as a whole: what a goal holds, how it shows, and how to-dos, notes and goal ideas join it. After every other step | Large | `design-mock` first |
| U5 | Delete old screens: `today`, `report`, `write`, `new`. `inbox` stays: it is the live Inbox | Small | U1, U2, S2 |

## Track E: Engine upkeep

**Done when:**

- fallow lists no unused exports in `engine/`.
- No test is skipped, and no test has `if` or `for` in it.
- Goals, subgoals and decisions come from the API. The app never edits a goal note by hand.

| # | Step | Size | Needs |
| --- | --- | --- | --- |
| E2 | Old repeat copies on note pages: check they read well | Small | none |
| E3 | Repeat history line for a to-do in another note: link it to the subject | Small | none |
| E4 | Dead code: 11 unused exports in `engine/` | Small | none |
| E9 | fallow flags complexity in `inline` and `continuationEnd` in `app/src/lib/notes/markdown.ts`. Split them up | Small | none |
| E10 | The note page finds a note's goals by parsing every goal body on the device (`goalsOf` in `app/src/lib/notes/goals.ts`). Serve a note's related goals from the server instead | Small | none |
| E5 | Test cleanup. Skipped: `app/test/shell/shell-frame/shell-frame.test.tsx` (tab bar rows; Settings now sits in the To-dos header) and `app/test/shell/unsorted-banner/unsorted-banner.test.tsx` (the banner now sits in To-dos). Brittle: Add panel tests find the blob by part of a class name; `mention.test.tsx` no longer checks the look | Small | after the UI settles |
