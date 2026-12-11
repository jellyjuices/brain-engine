# Roadmap

Updated 2026-12-11. The map of what is left to build. Each track has one file in [roadmap/](roadmap/) with its "Done when" checks and its steps. Open a track file only when you work on that track. The intent for every part is in [intent/](intent/README.md). When the roadmap and the intent disagree, the intent wins.

## Tracks

| Track                                        | Goal                                                                                                                            | Open steps                | State                                                       |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------- | ----------------------------------------------------------- |
| [P: Polish](roadmap/polish.md)               | The owner trusts the app on a low-energy day                                                                                    | P5, P22                   | Wait on D and E                                             |
| [S: Sorting](roadmap/sorting.md)             | Sorting happens for the owner, who can see and fix it                                                                           | S5, S7                    | Wait on F and H                                             |
| [T: Tags](roadmap/tags.md)                   | Light labels across the brain                                                                                                   | T4                        | Waits on C                                                  |
| [E: Engine upkeep](roadmap/engine.md)        | No dead code, no skipped or flaky tests                                                                                         | E11, E16, E17, E18        | E17 to send again. E18 after it. E11 waits on U6. E16 on I  |
| [I: Resources](roadmap/resources.md)         | A file or a pasted text becomes a resource, split like a journal into to-dos and notes, checked in Inbox                        | I7a, I7b                  | Both to send again (`i7a`, `i7b1` to `i7b4`)                |
| [Q: Ask the brain](roadmap/query.md)         | Find by words or a question; see how a subject changed and where the records differ from what the owner thinks                  | Q4, Q6, Q7, Q9, Q10b, Q12 | Mock approved. Q4a landed. The other 10 tasks to send again |
| [X: Outside sources](roadmap/outside.md)     | A link in a line is a reference: the helper pulls it into a stack, then sorts it into to-dos and notes to check                 | X12                       | Waits on P                                                  |
| [U: Screens](roadmap/screens.md)             | Each tab does what its intent says                                                                                              | U1 to U3, U5 to U7        | U2 needs a mock. The rest after I, Q and X                  |
| [R: Remote work](roadmap/remote.md)          | Intake and long jobs from any device, no Claude                                                                                 | R1, R3c, R4, R5, R6       | Waits on A and G                                            |
| [N: Intake tracks](roadmap/intake-tracks.md) | The first intake starts with work or with the owner, then hands off to the other                                                | N3 to N11                 | N10a landed. N3 failed on Qwen. N6b and N8 need mocks       |
| [L: Looks](roadmap/looks.md)                 | Each brain can look like its owner's own, with no redesign: a one-time desktop setup helper picks the look, Settings changes it | L6 to L10b                | L6 and L10a wait on J                                       |
| [M: MCP door](roadmap/door.md)               | The owner's own AI app reaches the brain from anywhere, and only the owner gets in                                              | M4, M5                    | M4 waits on K                                               |
| [Y: Plugins](roadmap/plugins.md)             | One plugin interface anyone can build on. The calendar and Hex come first, each with a switch and setup in Settings             | Y3 to Y6                  | Y4a to Y4d to send again. Y3 needs a mock. Y6 after Y4e     |

## Next, in order

1. The Qwen night (2026-12-11) stopped after 3 tasks: `q4a` and `n10a` landed, `n3` failed (context full, 4 intake tests broke), `y4a` stopped with no commit. The queue is empty. Send again: N3 to a Claude builder (Qwen failed it), then N4 to N7b on Qwen; `q4b` to `q12b`, `n10b` to `n10d`, `y4a` to `y4d`, I7a, I7b and E17 on Qwen, with `base: main` (the `jelly/side` branch is merged and gone). Delete the Ask and Resource mock files when their builds land (Q12b and I7b4). A Claude builder runs on Opus. Then E18 (health findings).
2. The owner's quick ones: L (deploy, then a 30 s voice check), B (calendar token value). Then the Y3, U2, N6b and N8 mocks with `design-mock`.
3. After that: X12 after P. Then U1, U3 and U5. U7 whenever the owner opens it with an agent. R1 after G. R4 after A. Y5 after the Y3 mock and Y4. U6, goals rethought, last. Then V2.

## For the owner

| #   | Task or choice                                                                                                                                                                                                           | Unblocks      |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------- |
| A   | Local model setup: another agent builds it. When it is done, give the harness and model details                                                                                                                          | R4, R3c       |
| C   | Old tags (frontmatter `tags:`): read them as tags, or rewrite them once with `brain migrate`                                                                                                                             | T4            |
| D   | Say where a note can go when it moves                                                                                                                                                                                    | P22           |
| E   | List what looks off on a small screen                                                                                                                                                                                    | P5            |
| F   | Run the hit-rate check on the real brain                                                                                                                                                                                 | S5            |
| G   | Say go for the tunnel check from outside                                                                                                                                                                                 | R1            |
| H   | A subject name of 2 letters stops matching: yes or no                                                                                                                                                                    | S7            |
| I   | A list in `me/settings.yaml` of words that are never subjects: yes or no                                                                                                                                                 | E16           |
| J   | Review [lab.html](design/brand/lab.html) and [setup-helper.html](design/brand/setup-helper.html): the shape sets and softness, the five looks, the setup helper, and yes or no to 3 new font packages                    | L6 to L10b    |
| K   | Run the door setup script, then connect one AI app to the door                                                                                                                                                           | M4, M5        |
| L   | Deploy the Worker, then record 30 s of voice in the app. Voice is built ([voice.md](intent/voice.md)); this checks the 60 s wait                                                                                         | Voice check   |
| B   | Put the calendar token the Worker uses now into `~/.config/brain/web.env` as `CAL_TOKEN=<token>`, before the Y4e build reaches the home server. No token kept: use Y6 or make a new one and add the feed in Google again | Calendar feed |
| P   | Give real keys for Figma, Slack and Google                                                                                                                                                                               | X12           |

## V2

After every track above. V1: the home helper adds the bits of a journal entry about a choice to that decision's note, on the check screen ([helpers.md](intent/helpers.md) aim 2); needs U1. V4: a resource can be a PDF or another format.

## Rules

- How work moves (builders, briefs, review, merge, what waits for the owner): `~/.claude/playbook/workflow.md`. How to read and update this map: the `roadmap` skill. Qwen presets: `fast-coder` for Small, `thinking-coder` for Medium. Split a Large step before you brief it.
- Easy setup, always: a step that adds a dependency, a config value or a job also updates `ops/setup.sh`, so a new owner gets it with no extra step.
- Keep this file and each track file under 60 lines. No story of what was done. Git keeps the history.
