# Roadmap

Updated 2026-12-04. The map of what is left to build. Each track has one file in [roadmap/](roadmap/) with its "Done when" checks and its steps. Open a track file only when you work on that track. The intent for every part is in [intent/](intent/README.md). When the roadmap and the intent disagree, the intent wins.

## Tracks

| Track | Goal | Open steps | State |
| --- | --- | --- | --- |
| [P: Polish](roadmap/polish.md) | The owner trusts the app on a low-energy day | P5, P16, P17, P20c, P21, P22, P24, P25 | P20c in the Qwen queue. Then P24, P25. P23 to P25: delete with links |
| [S: Sorting](roadmap/sorting.md) | Sorting happens for the owner, who can see and fix it | S5, S7 | Delete line route landed; the app does not use it yet |
| [T: Tags](roadmap/tags.md) | Light labels across the brain | T2d, T4 | Note page tags landed; T2d adds its missing tests |
| [U: Screens](roadmap/screens.md) | Each tab does what its intent says | U1 to U6 | After I, Q and O. U2 is now Brain tab and Settings only |
| [R: Remote work](roadmap/remote.md) | Intake and long jobs from any device, no Claude | R1, R3c, R4, R5, R6 | Waits on owner task A and owner go |
| [E: Engine upkeep](roadmap/engine.md) | No dead code, no skipped or flaky tests | E11 to E14 | Small fixes, any time |
| [I: Resources](roadmap/resources.md) | A file or a pasted text becomes a resource, split like a journal into to-dos and notes, checked in Inbox | I1 to I8 | Approved 2026-12-04. Has the resource page part of R4 |
| [Q: Ask the brain](roadmap/query.md) | Find by words or a question; see how a subject changed and where the records differ from what the owner thinks | Q1 to Q11 | Approved 2026-12-04. Has S6 (as Q11) and the Find part of U2 |
| [O: To-do order](roadmap/order.md) | The owner gives a to-do a priority, and lists sort by it as well as by date | O1 to O7 | Approved 2026-12-04, with the `· priority high/low` token |
| [X: Outside sources](roadmap/outside.md) | A link from another tool (Figma, Slack, Meet) becomes a note or to-do that links back. MVP is an agent skill | X1 to X6 | Approved 2026-12-04 |
| [N: Intake tracks](roadmap/intake-tracks.md) | The first intake starts with work or with the owner, then hands off to the other | N1 to N6 | Specs written 2026-12-05. Waits on the owner's yes |
| [H: Easy setup](roadmap/setup.md) | A new owner pulls the repo and it sets itself up, with little tech knowledge | H1 to H11 | Approved 2026-12-04 |

## Next, in order

1. Now: P20c (in the Qwen queue), then P24, P25, T2d.
2. Input and find: I1, I2, Q1, Q2, O1 to O3, P23 to P25. The mock steps (I3, Q3, O4) go to the owner. Then the rest of I, Q and O.
3. X1 to X3, then X4 to X6.
4. U1 to U4, then E, then R1 when the owner says go. R4 after owner task A.
5. U6, goals rethought, last.
6. V2.

H runs alongside: H1 to H5 first (Small, `ops/` only), whenever the queue is free.

## For the owner

| # | Task | Unblocks |
| --- | --- | --- |
| A | Local model setup: another agent builds it. When it is done, give the harness and model details | R4, R3c |

## V2

Start only after every track above.

- V1: the home helper adds the bits of a journal entry about a choice to that decision's note, as a Decisions group on the check screen ([helpers.md](intent/helpers.md) aim 2). Needs the decision page (U1).
- V3: brain look at onboarding. A setup step where the owner picks the main colour theme and the font styles. The app keeps the choice and can change it later in Settings. Needs a `design-mock` first.
- V4: a resource can be a PDF or another format. Needs text reading and a place for the raw file.

## Rules

- Builders: Qwen builds every step through `jelly task` (`fast-coder` for Small, `thinking-coder` for Medium and Large). Claude plans, reviews and lands. Claude builds only if Qwen fails and the owner says so.
- Easy setup, always: a step that adds a dependency, a config value or a job also updates `ops/setup.sh`, so a new owner gets it with no extra step.
- Delete a step the moment it lands, and update its row above. Delete a track file and its row when every "Done when" line is true.
- Keep this file under 60 lines and each track file under 60 lines. No story of what was done. Git keeps the history.
- The track file format and how to brief a builder from it: the `roadmap` skill.
