# Roadmap

Updated 2026-12-04. The map of what is left to build. Each track has one file in [roadmap/](roadmap/) with its "Done when" checks and its steps. Open a track file only when you work on that track. The intent for every part is in [intent/](intent/README.md). When the roadmap and the intent disagree, the intent wins.

## Tracks

| Track | Goal | Open steps | State |
| --- | --- | --- | --- |
| [P: Polish](roadmap/polish.md) | The owner trusts the app on a low-energy day | P5, P16, P17, P20, P21, P22 | P20 waits for the owner to point at the mark |
| [S: Sorting](roadmap/sorting.md) | Sorting happens for the owner, who can see and fix it | S5, S6, S7, S14, S15, S16 | S14 to S16 are ready to build |
| [T: Tags](roadmap/tags.md) | Light labels across the brain | T2, T4 | T2a in progress, T2b next |
| [U: Screens](roadmap/screens.md) | Each tab does what its intent says | U1 to U6 | Ready after S and P20 |
| [R: Remote work](roadmap/remote.md) | Intake and long jobs from any device, no Claude | R1, R3c, R4, R5, R6 | Waits on owner task A and owner go |
| [E: Engine upkeep](roadmap/engine.md) | No dead code, no skipped or flaky tests | E11 to E14 | Small fixes, any time |

## Next, in order

1. T2 (T2a, then T2b).
2. S14 to S16, then P20.
3. U1 to U4, then E, then R1 when the owner says go.
4. R4 after owner task A.
5. U6, goals rethought, last.
6. V2.

## For the owner

| # | Task | Unblocks |
| --- | --- | --- |
| A | Local model setup: another agent builds it. When it is done, give the harness and model details | R4, R3c |

## V2

Start only after every track above.

- V1: the home helper adds the bits of a journal entry about a choice to that decision's note, as a Decisions group on the check screen ([helpers.md](intent/helpers.md) aim 2). Needs the decision page (U1).
- V3: brain look at onboarding. A setup step where the owner picks the main colour theme and the font styles. The app keeps the choice and can change it later in Settings. Needs a `design-mock` first.

## Rules

- Builders: Qwen builds every step through `jelly task` (`fast-coder` for Small, `thinking-coder` for Medium and Large). Claude plans, reviews and lands. Claude builds only if Qwen fails and the owner says so.
- Delete a step the moment it lands, and update its row above. Delete a track file and its row when every "Done when" line is true.
- Keep this file under 60 lines and each track file under 60 lines. No story of what was done. Git keeps the history.
- The track file format and how to brief a builder from it: the `roadmap` skill.
