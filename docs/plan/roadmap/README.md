# Roadmap

Updated 2026-12-03. This folder lists what is left to build, and how we know each part is done. The intent for every part is in [docs/intent/](../../intent/README.md). When the roadmap and the intent disagree, the intent wins.

Read this file for the lay of the land. Open a track file only when you work on that track.

## Tracks

| Track | File | Open steps | State |
| --- | --- | --- | --- |
| P: Polish and UX safety | [polish.md](polish.md) | P5, P16, P17, P20, P21 | P20 waits for the owner to point at the mark |
| S: Sorting | [sorting.md](sorting.md) | S5, S6, S7, S14, S15, S16 | S14 to S16 are ready to build |
| R: Remote work and the local model add-on | [remote.md](remote.md) | R1, R3c, R4, R5, R6 | Waits on owner task A and owner go |
| T: Tags | [tags.md](tags.md) | T2, T3, T4 | T2 and T3 in progress |
| U: Screens left | [screens.md](screens.md) | U1 to U6 | Ready after S and P20 |
| E: Engine upkeep | [engine.md](engine.md) | E11, E12, E13 | Small fixes, any time |

## Next, in order

1. T2 and T3.
2. S14 to S16, then P20.
3. U1 to U4, then E, then R1 when the owner says go.
4. R4 after owner task A.
5. U6, goals rethought, last.
6. V2.

## For the owner

| # | Task | Notes |
| --- | --- | --- |
| A | Local model setup: another agent builds it. When it is done, give the harness and model details | R4 and R3c wait on this |

## V2

Features the brain does not need yet. Start them only after every step above.

| # | Feature | Notes |
| --- | --- | --- |
| V1 | The home helper adds the bits of a journal entry about a choice to that decision's note, as a Decisions group on the check screen ([helpers.md](../../intent/helpers.md) aim 2) | Needs the decision page (U1) |

## How a track file works

Each track file has five parts:

- **Intent**: why the track exists, with a link to its intent doc.
- **Done when**: plain checks. Each line is true or false. A reviewer agent can check it against the code or the app. No line like "feels good".
- **Limits**: what must stay true while the work goes on.
- **Now**: what is built today. At most 3 lines: only what a builder needs and cannot read in the code.
- **Steps**: open tasks, with size and what each needs.

Rules:

- Delete a step the moment it lands. Update the "Open steps" cell in the table above.
- A track is done when every "Done when" line is true. Then delete its file and its row. Git keeps the history.
- A new track gets a new file and a row. Keep a track file under 60 lines.
- Never write a story of what was done.
- **To brief a builder**: give it the step, the track's intent and its "Done when" lines.
- **To check the work**: give `web-reviewer` or `engine-reviewer` the same lines.

## How to work here

- Work in the main checkout, on `main`. Commit by path. Never push. The owner pushes.
- No worktrees, unless two agents write the same files at the same time. `jelly task` makes its own.
- `brain serve` and the jobs run from this checkout on the home server. Keep the gates passing between commits.
- After a change to the server, restart it: `launchctl kickstart -k gui/$(id -u)/com.brain.serve`.
- The owner checks screens by using the app while building. A visual check is not a blocker.
- The owner approves every structure, tech and design change.
- Builders: Qwen builds every step through `jelly task` (`fast-coder` for Small, `thinking-coder` for Medium and Large). Claude plans, reviews and lands. Claude builds only if Qwen fails and the owner says so.
- When a new feature breaks an old test on purpose, build the feature first. Skip the old test and add it as a step in [engine.md](engine.md).

## Checks

| Where | Command |
| --- | --- |
| Everything | `npm run gates` at the root |
| Engine only | `npm run test:engine`, `npm run check` |
| App only | `npm run typecheck`, `npm run test:app`, `npm run build` |
| Notes | `brain check` |
