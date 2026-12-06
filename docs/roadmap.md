# Roadmap

Updated 2026-12-06. The map of what is left to build. Each track has one file in [roadmap/](roadmap/) with its "Done when" checks and its steps. Open a track file only when you work on that track. The intent for every part is in [intent/](intent/README.md). When the roadmap and the intent disagree, the intent wins.

## Tracks

| Track | Goal | Open steps | State |
| --- | --- | --- | --- |
| [P: Polish](roadmap/polish.md) | The owner trusts the app on a low-energy day | P5, P16, P17, P21, P22, P24, P25 | P24 run and fix run failed (no route test); next builder is Claude. P25 after it. P5 and P22 wait on D and E |
| [S: Sorting](roadmap/sorting.md) | Sorting happens for the owner, who can see and fix it | S5, S7, S8 | S8 is ready. S5 and S7 wait on F and H |
| [T: Tags](roadmap/tags.md) | Light labels across the brain | T4 | Waits on C |
| [E: Engine upkeep](roadmap/engine.md) | No dead code, no skipped or flaky tests | E11 to E17 | E14 run and fix run failed (Inbox guess test still flaky); next builder is Claude. E12, E13 and E17 are ready. E16 waits on I |
| [I: Resources](roadmap/resources.md) | A file or a pasted text becomes a resource, split like a journal into to-dos and notes, checked in Inbox | I1 to I8 | I1 run and fix run failed (typecheck in file.test.ts); next builder is Claude. I2 is ready |
| [Q: Ask the brain](roadmap/query.md) | Find by words or a question; see how a subject changed and where the records differ from what the owner thinks | Q1 to Q11 | Q1, Q5 and Q11 are ready |
| [O: To-do order](roadmap/order.md) | The owner gives a to-do a priority, and lists sort by it as well as by date | O1 to O7 | O1 built on `jelly/o1-priority-token`, reviewed, waits for merge |
| [X: Outside sources](roadmap/outside.md) | A link from another tool (Figma, Slack, Meet) becomes a note or to-do that links back. MVP is an agent skill | X1 to X6 | X1 is ready |
| [H: Easy setup](roadmap/setup.md) | A new owner pulls the repo and it sets itself up, with little tech knowledge | H1 to H11 | H1 to H5 are ready |
| [U: Screens](roadmap/screens.md) | Each tab does what its intent says | U1 to U6 | After I, Q, O and X |
| [R: Remote work](roadmap/remote.md) | Intake and long jobs from any device, no Claude | R1, R3c, R4, R5, R6 | Waits on A and G |
| [N: Intake tracks](roadmap/intake-tracks.md) | The first intake starts with work or with the owner, then hands off to the other | N1 to N8 | Waits on B |
| [L: Looks](roadmap/looks.md) | Each brain can look like its owner's own, with no redesign: a one-time desktop setup helper picks the look, Settings changes it | L1 to L10b | L1, L2, L3 and L5 are ready. L6 and L10a wait on J |

## Next, in order

1. O1 waits for merge. P24, E14 and I1 failed two Qwen runs each: Claude builds them next, from their `jelly/<id>` branches. Then P25, on P24's branch.
2. Ready, no owner input: I2, O2, O3, Q1, Q2, Q5, Q11, X1. Then the small ones: P16, P17, P21, S8, E12, E13, E17.
3. The mock steps I3, Q3 and O4 go to the owner. Then the rest of I, Q and O.
4. X2 to X6.
5. U1 to U5. R1 on the owner's go. R4 after owner task A.
6. N, after the owner answers B.
7. U6, goals rethought, last. Then V2.

H runs alongside: H1 to H5 first (Small, `ops/` only), whenever the queue is free. L1, L2, L3 and L5 run alongside too (Small, no change on screen).

## For the owner

| # | Task or choice | Unblocks |
| --- | --- | --- |
| A | Local model setup: another agent builds it. When it is done, give the harness and model details | R4, R3c |
| B | Mindset gets its own lens: yes or no ([me-and-intake.md](intent/me-and-intake.md) open question 1) | N1, then all of N |
| C | Old tags (frontmatter `tags:`): read them as tags, or rewrite them once with `brain migrate` | T4 |
| D | Say where a note can go when it moves | P22 |
| E | List what looks off on a small screen | P5 |
| F | Run the hit-rate check on the real brain | S5 |
| G | Say go for the tunnel check from outside | R1 |
| H | A subject name of 2 letters stops matching: yes or no | S7 |
| I | A list in `me/settings.yaml` of words that are never subjects: yes or no | E16 |
| J | Review [lab.html](design/brand/lab.html) and [setup-helper.html](design/brand/setup-helper.html): the shape sets and softness, the five looks, the setup helper, and yes or no to 3 new font packages | L6 to L10b |

## V2

Start only after every track above.

- V1: the home helper adds the bits of a journal entry about a choice to that decision's note, as a Decisions group on the check screen ([helpers.md](intent/helpers.md) aim 2). Needs the decision page (U1).
- V4: a resource can be a PDF or another format. Needs text reading and a place for the raw file.

## Rules

- How work moves (builders, briefs, review, merge, what waits for the owner): `~/.claude/playbook/workflow.md`. How to read and update this map: the `roadmap` skill.
- Qwen presets: `fast-coder` for Small, `thinking-coder` for Medium. Split a Large step before you brief it.
- Easy setup, always: a step that adds a dependency, a config value or a job also updates `ops/setup.sh`, so a new owner gets it with no extra step.
- Keep this file and each track file under 60 lines. No story of what was done. Git keeps the history.
