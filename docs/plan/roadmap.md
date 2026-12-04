# Roadmap

Updated 2026-12-03. This lists what is left to build, and how we know each part is done. The intent for every part is in [docs/intent/](../intent/README.md). When this file and the intent disagree, the intent wins.

## How this file works

Work is split into tracks. Each track has five parts:

- **Intent**: why the track exists, with a link to its intent doc.
- **Done when**: plain checks. Each line is true or false. A reviewer agent can check it against the code or the app. No line like "feels good".
- **Limits**: what must stay true while the work goes on.
- **Now**: what is built today.
- **Steps**: open tasks, with size and what each needs.

A track is done when every "Done when" line is true. Then delete the track. Git keeps the history.

Keep this file short. Delete a step the moment it lands. "Now" is at most 3 lines: only what a builder needs and cannot read in the code. Never a story of what was done.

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
- Builders: Qwen builds every step through `jelly task` (`fast-coder` for Small, `thinking-coder` for Medium and Large). Claude plans, reviews and lands. Claude builds only if Qwen fails and the owner says so.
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
| A | Local model setup: another agent builds it. When it is done, give the harness and model details. R4 and R3c wait on this | R4 starts after |

## Next, in order

1. T2 and T3. 2. S14 to S16, then P20. 3. U1 to U4, then E, then R1 when the owner says go. 4. R4 after owner task A. 5. U6, goals rethought, last. 6. V2.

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

**Now:** every "Done when" line is true in code except the owner's small-screen check. Writes go through `saveFlow` (toast names the place, Undo, offline queue). Goal fields save through `POST /api/goal-fields` with a `base` hash.

| # | Step | Size | Needs |
| --- | --- | --- | --- |
| P5 | Visual sweep: the owner lists what looks off on a small screen, and agents fix it with `build-ui` | Small each | owner list |
| P16 | A to-do typed with a date or `@Name` in its words is saved as plain text. The app now reads them for show (`inlineParts`), but the save path should write real `· due` and `· with` tokens. Find which path keeps them raw | Small | none |
| P17 | After Delete on a note page, "Note not on this device yet" may flash while the app goes back | Small | none |
| P20 | Inbox: each row shows the day it was added. Sort gets one more step after the subject: pick a date for the to-do. Remove the check mark look the owner calls ugly (ask which one first: the row badge or `· check`) | Medium | owner points at the mark |

## Track S: Sorting

**Intent:** sorting happens for the owner, and they can see and fix it. See [helpers.md](../intent/helpers.md).

**Done when:**

- No add files itself, however sure the guess. It files only when the owner taps a suggested subject.
- An add with no tap waits in Inbox. Its row shows when it has a guess. A tap on the row opens the sort sheet with the guess first, and a tap on the guess files it.
- The owner can clear all of Inbox in one go, row after row, with no trip back to the list between rows.
- A filed line can be moved to another subject from the app. The move is logged and can be undone. Tags are Track T.
- After the owner moves a line, the next add with the same words goes to the new subject.
- A hand-run check on the real brain gives a hit rate, and the number is written here.

**Limits:** no AI needed to sort. A sort writes one log entry. An unsure filing carries `· check`.

**Now:** core in `engine/shared/sort/`. Every device add waits in Inbox (`hold`). Move is on the to-do sheet through `POST /api/move-line` (subject picker with `existingOnly`, toast links to the subject). A move teaches the sorter (`.sort-learned`, `guessFor`). A near guess sums each subject's 3 best hits. `POST /api/sort` with `more: true` adds bits to a journal sorted before.

| # | Step | Size | Needs |
| --- | --- | --- | --- |
| S5 | Hit-rate check on the real brain | Small | owner runs it |
| S6 | Meaning search on a device, once `embedQuery` is real | Medium | none |
| S7 | Shared core: raise `MIN_NAME` in `engine/shared/sort/names.ts` from 2 to 3, to match the app chips | Small | owner yes |
| S14 | `POST /api/add` with `kind` fact and `people` files the line but drops the link: the check then says the subject "mentions Baptiste, not linked". Write the `with` link on the line, as a sort bit does | Small | none |
| S15 | Deleting a journal leaves the lines filed from it with a dead `from` link, and the check reports a broken link on each. On delete, drop the `from` part of those lines (or keep the link pointing at `.archive/`), in the same undo | Small | none |
| S16 | No route deletes a filed fact or feeling line. `POST /api/drop` takes only to-dos. Add one that removes a line by path and line, logged and undoable | Small | none |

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

**Now:** design in [jobs-spec.md](../design/jobs-spec.md). Spec steps 1 and 2 are in `engine/src/helper/`: config (off unless `BRAIN_HELPER_URL` and `BRAIN_HELPER_MODEL`, loopback only), runner, job store, one worker, routes, and the `split` kind. Found bits wait as a group on the check screen (`/check/<id>`, [found-check-spec.md](../design/found-check-spec.md)). Kept goal ideas wait on the Goals tab behind one banner (`GET /api/goal-ideas`). Intake still runs as `brain intake` in a Claude chat.

| # | Step | Size | Needs |
| --- | --- | --- | --- |
| R1 | Tunnel check from outside | Small | owner says go |
| R3c | A model per job: a small model kept loaded for quick jobs, the large one loaded on demand for split and enrich. Config lines, not code | Small | owner yes |
| R4 | Intake in the app, on server steps, plus file page job states. Steps 6 to 8 of [jobs-spec.md](../design/jobs-spec.md). A file page uses the same reading words as its Inbox row, and shows `enrich` groups too (`FileSplitRow` shows only `split` today) | Large | owner task A |
| R5 | Remove `brain intake` and `brain thread`. Update `AGENTS.md`, `brain-cli.md`, CLI help; run `brain migrate` | Small | R4 |
| R6 | Start the server on demand (optional) | Medium | owner wants it |

## Track T: Tags

**Intent:** light labels across the brain. See [tags.md](../intent/tags.md).

**Done when:**

- A to-do, a note, a person, a place or a thing can carry many tags, stored as `#word` in its text.
- A tag has no page and no note.
- The owner adds and removes tags in one sheet: picked tags first with no search, search order while typing, and "Add <words> as a tag" last. The write is logged and has Undo.
- Adding or removing a tag never moves a line.
- A tag picked at add only labels the add. It does not pick where it is filed.
- Find shows everything that names a tag.

**Now:** the reader is `@shared/tags`. `POST /api/tags` (`{ path, line?, add?, remove? }`) tags a line or a note, logged and undoable; `GET /api/tags` lists tags with counts. A tag at add becomes `#word`. The app has `TagPicker` and `tag-order.ts`, not used yet.

| # | Step | Size | Needs |
| --- | --- | --- | --- |
| T2 | App: "Manage tags" on the to-do sheet, a note page and the long-press menu, with `TagPicker` | Medium | T1 |
| T3 | Find by tag | Small | T1 |
| T4 | Old tags (frontmatter `tags:`, tags picked at add): read as tags, or rewrite once with `brain migrate` | Small | owner yes |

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
| U4 | Drafts kept on the device, synced with `save_draft`, the Add boxes included ([one-editor-spec.md](../design/one-editor-spec.md) build item 9) | Small | none |
| U6 | Goals rethought as a whole: what a goal holds, how it shows, and how to-dos, notes and goal ideas join it. After every other step | Large | `design-mock` first |
| U5 | Delete old screens: `today`, `report`, `write`, `new`. `inbox` stays: it is the live Inbox | Small | U1, U2, S2 |

## Track E: Engine upkeep

**Done when:**

- fallow lists no unused exports in `engine/`.
- No test is skipped, and no test has `if` or `for` in it.
- Goals, subgoals and decisions come from the API. The app never edits a goal note by hand.

| # | Step | Size | Needs |
| --- | --- | --- | --- |
| E11 | The goal page pencil still opens the whole goal note in the note editor. Decide with U6 | Small | U6 |
| E13 | Flaky under load: "when offline the change waits" in `goal-fields.test.tsx` and the offline decline in `goal-ideas.test.tsx`. Cause not found. Also "stays on the last step..." in `goal-build.test.tsx` (about 1 run in 7): `go("/goals")` races the path check. Rename that test: it says "the Mac" | Small | none |
| E12 | A repeat history line shows its raw `re [Subject](path)` text on the note page. Draw it as a link | Small | none |
