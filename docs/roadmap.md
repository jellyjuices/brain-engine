# Roadmap

Updated 2026-12-09. The map of what is left to build. Each track has one file in [roadmap/](roadmap/) with its "Done when" checks and its steps. Open a track file only when you work on that track. The intent for every part is in [intent/](intent/README.md). When the roadmap and the intent disagree, the intent wins.

## Tracks

| Track                                        | Goal                                                                                                                            | Open steps                   | State                                      |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- | ------------------------------------------ |
| [P: Polish](roadmap/polish.md)               | The owner trusts the app on a low-energy day                                                                                    | P5, P22                      | Wait on D and E                            |
| [S: Sorting](roadmap/sorting.md)             | Sorting happens for the owner, who can see and fix it                                                                           | S5, S7                       | Wait on F and H                            |
| [T: Tags](roadmap/tags.md)                   | Light labels across the brain                                                                                                   | T4                           | Waits on C                                 |
| [E: Engine upkeep](roadmap/engine.md)        | No dead code, no skipped or flaky tests                                                                                         | E11, E16                     | E11 waits on U6. E16 waits on I            |
| [I: Resources](roadmap/resources.md)         | A file or a pasted text becomes a resource, split like a journal into to-dos and notes, checked in Inbox                        | I3, I4, I7                   | The I3 mock waits on O                     |
| [Q: Ask the brain](roadmap/query.md)         | Find by words or a question; see how a subject changed and where the records differ from what the owner thinks                  | Q3, Q4, Q6, Q7, Q9, Q10, Q12 | The Q3 mock waits on N                     |
| [X: Outside sources](roadmap/outside.md)     | A link in a line is a reference: the helper pulls it into a stack, then sorts it into to-dos and notes to check                 | X12                          | Waits on P                                 |
| [H: Easy setup](roadmap/setup.md)            | A new owner pulls the repo and it sets itself up, with little tech knowledge                                                    | H10                          | Waits on M                                 |
| [U: Screens](roadmap/screens.md)             | Each tab does what its intent says                                                                                              | U1 to U3, U5 to U7           | U2 needs a mock. The rest after I, Q and X |
| [R: Remote work](roadmap/remote.md)          | Intake and long jobs from any device, no Claude                                                                                 | R1, R3c, R4, R5, R6          | Waits on A and G                           |
| [N: Intake tracks](roadmap/intake-tracks.md) | The first intake starts with work or with the owner, then hands off to the other                                                | N1 to N8                     | Waits on B                                 |
| [L: Looks](roadmap/looks.md)                 | Each brain can look like its owner's own, with no redesign: a one-time desktop setup helper picks the look, Settings changes it | L6 to L10b                   | L6 and L10a wait on J                      |
| [M: MCP door](roadmap/door.md)               | The owner's own AI app reaches the brain from anywhere, and only the owner gets in                                              | M4, M5                       | M4 waits on K                              |
| [Y: Plugins](roadmap/plugins.md)             | The calendar and Hex are plugins the owner turns on and sets up in Settings                                                     | Y1 to Y5                     | Waits on Q                                 |

## Next, in order

1. The owner's quick ones: L (deploy, then a 30 s voice check), N and O (the two mocks), M (H10), Q (the plugin word). With no owner input: the U2 mock with `design-mock`.
2. After N and O: the rest of Q and I. X12 after P. Then U1, U3 and U5. U7 whenever the owner opens it with an agent. R1 after G. R4 after A. Track N after B. Y after Q. U6, goals rethought, last. Then V2.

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
| L   | Deploy the Worker, then record 30 s of voice in the app. Voice is built ([voice.md](intent/voice.md)); this checks the 60 s wait                                                                      | Voice check       |
| M   | Make the H10 fix to `ops/go-live.sh` with an agent, or let one edit it: `.claude/settings.json` blocks agent edits to it                                                                              | H10               |
| N   | Check Mocks/Ask (round 2) in Storybook                                                                                                                                                                | Q3, then Q        |
| O   | Check Mocks/Resource A2 (round 2) in Storybook                                                                                                                                                        | I3, then I4, I7   |
| P   | Give real keys for Figma, Slack and Google                                                                                                                                                            | X12               |
| Q   | Say yes to the plugin intent: the calendar and Hex become plugins set up in Settings, which today shows statuses only. Pick the word the screen uses (plugin or another)                              | Y1, then all of Y |

## V2

After every track above. V1: the home helper adds the bits of a journal entry about a choice to that decision's note, on the check screen ([helpers.md](intent/helpers.md) aim 2); needs U1. V4: a resource can be a PDF or another format.

## Rules

- How work moves (builders, briefs, review, merge, what waits for the owner): `~/.claude/playbook/workflow.md`. How to read and update this map: the `roadmap` skill. Qwen presets: `fast-coder` for Small, `thinking-coder` for Medium. Split a Large step before you brief it.
- Easy setup, always: a step that adds a dependency, a config value or a job also updates `ops/setup.sh`, so a new owner gets it with no extra step.
- Keep this file and each track file under 60 lines. No story of what was done. Git keeps the history.
