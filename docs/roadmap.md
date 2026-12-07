# Roadmap

Updated 2026-12-07. The map of what is left to build. Each track has one file in [roadmap/](roadmap/) with its "Done when" checks and its steps. Open a track file only when you work on that track. The intent for every part is in [intent/](intent/README.md). When the roadmap and the intent disagree, the intent wins.

## Tracks

| Track                                        | Goal                                                                                                                            | Open steps             | State                                                  |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ---------------------- | ------------------------------------------------------ |
| [P: Polish](roadmap/polish.md)               | The owner trusts the app on a low-energy day                                                                                    | P5, P16, P17, P21, P22 | P16, P17 and P21 are ready. P5 and P22 wait on D and E |
| [S: Sorting](roadmap/sorting.md)             | Sorting happens for the owner, who can see and fix it                                                                           | S5, S7, S8             | S8 is ready. S5 and S7 wait on F and H                 |
| [T: Tags](roadmap/tags.md)                   | Light labels across the brain                                                                                                   | T4                     | Waits on C                                             |
| [E: Engine upkeep](roadmap/engine.md)        | No dead code, no skipped or flaky tests                                                                                         | E11, E12, E13, E16     | E12 and E13 are ready. E16 waits on I                  |
| [I: Resources](roadmap/resources.md)         | A file or a pasted text becomes a resource, split like a journal into to-dos and notes, checked in Inbox                        | I2 to I8               | I2 is ready                                            |
| [Q: Ask the brain](roadmap/query.md)         | Find by words or a question; see how a subject changed and where the records differ from what the owner thinks                  | Q3 to Q11              | Q5 and Q11 are ready                                   |
| [O: To-do order](roadmap/order.md)           | The owner gives a to-do a priority, and lists sort by it as well as by date                                                     | O2, O3b to O7          | O2 and O3b are ready                                   |
| [X: Outside sources](roadmap/outside.md)     | A link in a line is a reference: the helper pulls it into a stack, then sorts it into to-dos and notes to check                 | X4 to X11              | X4, X7 and X8 are ready. X9 waits on I2                |
| [W: Voice](roadmap/voice.md)                 | The owner speaks into Hex, and "brain …" becomes a journal entry                                                                | W1, W2                 | W1 is ready                                            |
| [H: Easy setup](roadmap/setup.md)            | A new owner pulls the repo and it sets itself up, with little tech knowledge                                                    | H4 to H11              | H4 and H5 are ready                                    |
| [U: Screens](roadmap/screens.md)             | Each tab does what its intent says                                                                                              | U1 to U6               | After I, Q, O and X                                    |
| [R: Remote work](roadmap/remote.md)          | Intake and long jobs from any device, no Claude                                                                                 | R1, R3c, R4, R5, R6    | Waits on A and G                                       |
| [N: Intake tracks](roadmap/intake-tracks.md) | The first intake starts with work or with the owner, then hands off to the other                                                | N1 to N8               | Waits on B                                             |
| [L: Looks](roadmap/looks.md)                 | Each brain can look like its owner's own, with no redesign: a one-time desktop setup helper picks the look, Settings changes it | L2 to L4, L6 to L10b   | L2 and L3 are ready. L6 and L10a wait on J             |
| [M: MCP door](roadmap/door.md)               | The owner's own AI app reaches the brain from anywhere, and only the owner gets in                                              | M2 to M5               | M2 is ready. M4 waits on K                             |

## Next, in order

1. M2 (the Access app and the door DNS in the setup script), rebriefed as M2c.
2. Ready, no owner input: I2, O2, O3b, Q5, Q11, X4, X7, X8, W1. Then the small ones: P16, P17, P21, S8, E12, E13.
3. The mock steps I3, Q3 and O4 go to the owner. Then the rest of I, Q and O.
4. X9 to X11 after I2, then X5 and X6. W2. Then U1 to U5. R1 on the owner's go. R4 after owner task A.
5. N, after the owner answers B. U6, goals rethought, last. Then V2.

H runs alongside: H4 and H5 first (Small, `ops/` only), whenever the queue is free. L2 and L3 run alongside too (Small, no change on screen).

## For the owner

| #   | Task or choice                                                                                                                                                                                        | Unblocks          |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| A   | Local model setup: another agent builds it. When it is done, give the harness and model details                                                                                                       | R4, R3c           |
| B   | Mindset gets its own lens: yes or no ([me-and-intake.md](intent/me-and-intake.md) open question 1)                                                                                                    | N1, then all of N |
| C   | Old tags (frontmatter `tags:`): read them as tags, or rewrite them once with `brain migrate`                                                                                                          | T4                |
| D   | Say where a note can go when it moves                                                                                                                                                                 | P22               |
| E   | List what looks off on a small screen                                                                                                                                                                 | P5                |
| F   | Run the hit-rate check on the real brain                                                                                                                                                              | S5                |
| G   | Say go for the tunnel check from outside                                                                                                                                                              | R1                |
| H   | A subject name of 2 letters stops matching: yes or no                                                                                                                                                 | S7                |
| I   | A list in `me/settings.yaml` of words that are never subjects: yes or no                                                                                                                              | E16               |
| J   | Review [lab.html](design/brand/lab.html) and [setup-helper.html](design/brand/setup-helper.html): the shape sets and softness, the five looks, the setup helper, and yes or no to 3 new font packages | L6 to L10b        |
| K   | Run the door setup script, then connect one AI app to the door                                                                                                                                        | M4, M5            |

## V2

After every track above. V1: the home helper adds the bits of a journal entry about a choice to that decision's note, on the check screen ([helpers.md](intent/helpers.md) aim 2); needs U1. V4: a resource can be a PDF or another format.

## Rules

- How work moves (builders, briefs, review, merge, what waits for the owner): `~/.claude/playbook/workflow.md`. How to read and update this map: the `roadmap` skill.
- Qwen presets: `fast-coder` for Small, `thinking-coder` for Medium. Split a Large step before you brief it.
- Easy setup, always: a step that adds a dependency, a config value or a job also updates `ops/setup.sh`, so a new owner gets it with no extra step.
- Keep this file and each track file under 60 lines. No story of what was done. Git keeps the history.
