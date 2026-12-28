# Roadmap

Updated 2026-12-28. The map of what is left to build. Each track has one file in [roadmap/](roadmap/) with its "Done when" checks and its steps. Open a track file only when you work on that track. The intent for every part is in [intent/](intent/README.md). When the roadmap and the intent disagree, the intent wins.

## Tracks

| Track                                        | Goal                                                                                                                            | Open steps                  | State                                                                                                      |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | --------------------------- | ---------------------------------------------------------------------------------------------------------- |
| [P: Polish](roadmap/polish.md)               | The owner trusts the app on a low-energy day                                                                                    | P22                         | P22 waits on D                                                                                             |
| [S: Sorting](roadmap/sorting.md)             | Sorting happens for the owner, who can see and fix it                                                                           | S6b, S7                     | Both in the Claude batch of 2026-12-28                                                                     |
| [T: Tags](roadmap/tags.md)                   | Light labels across the brain                                                                                                   | T4, T5                      | T5 in the Claude batch of 2026-12-28. T4 waits on C                                                        |
| [E: Engine upkeep](roadmap/engine.md)        | No dead code, no skipped or flaky tests                                                                                         | E11, E16, E19, E22 to E28   | E22 to E27 and E29 in the Claude batch of 2026-12-28. E28 ready. E11 waits on U6                           |
| [I: Resources](roadmap/resources.md)         | A file or a pasted text becomes a resource, split like a journal into to-dos and notes, checked in Inbox                        | I7b, I8                     | I8 in the Claude batch of 2026-12-28                                                                       |
| [Q: Ask the brain](roadmap/query.md)         | Find by words or a question; see how a subject changed and where the records differ from what the owner thinks                  | Q6, Q7, Q9, Q10b, Q12       | All in the Claude batch of 2026-12-28                                                                      |
| [X: Outside sources](roadmap/outside.md)     | A link in a line is a reference: the helper pulls it into a stack, then sorts it into to-dos and notes to check                 | X12                         | Waits on P                                                                                                 |
| [U: Screens](roadmap/screens.md)             | Each tab does what its intent says                                                                                              | U1 to U3, U5 to U8          | U7 waits on I, U8 on L. U2 needs a mock                                                                    |
| [R: Remote work](roadmap/remote.md)          | Intake and long jobs from any device, no Claude                                                                                 | R3c, R4, R5, R6             | Waits on A                                                                                                 |
| [N: Intake tracks](roadmap/intake-tracks.md) | The first intake starts with work or with the owner, then hands off to the other                                                | N6b, N7, N8, N11            | N7, N7b, N11 and the N6b and N8 mocks in the Claude batch of 2026-12-28                                    |
| [L: Looks](roadmap/looks.md)                 | Each brain can look like its owner's own, with no redesign: a one-time desktop setup helper picks the look, Settings changes it | L6 to L10b                  | L6 and L10a wait on J                                                                                      |
| [M: MCP door](roadmap/door.md)               | The owner's own AI app reaches the brain from anywhere, and only the owner gets in                                              | M4, M5                      | M4 waits on K                                                                                              |
| [W: No domain](roadmap/no-domain.md)         | A new owner reaches the brain with one Cloudflare account and pairs each device with a QR, desktop and menu bar too             | W1, W2, W4 to W6, W8 to W12 | W3 and W7 are built. W1 waits on H. W2 and the W5, W8, W11 and W12 mocks in the Claude batch of 2026-12-28 |
| [UP: Updates](roadmap/update.md)             | A new version reaches every owner with one tap in Settings, and the daily check costs almost nothing                            | UP3b, UP4 to UP6            | UP1 to UP3 are built. UP3b, UP4 and the UP5 mock in the Claude batch of 2026-12-28                         |
| [Y: Plugins](roadmap/plugins.md)             | One plugin interface anyone can build on. The calendar and Hex come first, each with a switch and setup in Settings             | Y3 to Y6                    | Y4e, Y6 and the Y3 mock in the Claude batch of 2026-12-28                                                  |

## Next, in order

1. There is no Qwen queue. Claude builders build every step: Opus for Medium and Large, Sonnet for Small. Large work first, whole tracks at a time (owner, 2026-12-28). Land the Claude batch of 2026-12-28, eight builders: UP3b and UP4; Q6, Q7, Q9, Q10b, Q12 and the `copy.ask` tidy; N7, N7b, N11; E22 to E27 and S7; Y4e and Y6; T5, S6b, I8, W2, E29; the W8, W5, W11, W12 and UP5 mocks; the Y3, N6b, N8 and U2 mocks. Then E28. `file-results.test.tsx` failed once in a full app run and passes alone (flaky).
2. The owner's feedback on the mock rounds, then build W8, W5, W11, W12, UP5, Y5, N6b and N8 from them. H (Workers VPC check) unblocks W1 and W4.
3. After that: E16 (never-subject words). E19 (settings out of `me/`) after N7b. X12 (OAuth 2 sign-in) after the Y3 mock, then P. Then U1, U3 and U5. U7 after I, U8 after L. R4 after A. Y5 after the Y3 mock and Y4. U6, goals rethought, last. Then V2.

## For the owner

| #   | Task or choice                                                                                                                                                                                        | Unblocks   |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| A   | Local model setup: another agent builds it. When it is done, give the harness and model details                                                                                                       | R4, R3c    |
| C   | Old tags (frontmatter `tags:`): read them as tags, or rewrite them once with `brain migrate`                                                                                                          | T4         |
| D   | Say where a note can go when it moves                                                                                                                                                                 | P22        |
| J   | Review [lab.html](design/brand/lab.html) and [setup-helper.html](design/brand/setup-helper.html): the shape sets and softness, the five looks, the setup helper, and yes or no to 3 new font packages | L6 to L10b |
| K   | Run the door setup script, then connect one AI app to the door                                                                                                                                        | M4, M5     |
| P   | Sign in to Figma, Slack and Google with OAuth 2, once the X12 sign-in is built                                                                                                                        | X12        |
| I   | Pick one editor way: read [editor-audit.md](design/editor-audit.md), then the stories in Mocks / Editor pages (E1 one editor page, E2 one edit sheet, E3 edit in place). Agent pick: E1               | U7         |
| L   | Pick one way for targets: read [target-vs-todo.md](design/target-vs-todo.md). Agent pick: 1, a target is a rung on a ladder with its own look                                                         | U8         |
| H   | Say go for a test Worker and a Workers VPC service on your Cloudflare account. Nothing live changes                                                                                                   | W1         |
| O   | After W4: run the new setup and deploy, check the app and voice from outside, then delete the home server's public DNS name                                                                           | W done     |

## V2

After every track above. V1: the home helper adds the bits of a journal entry about a choice to that decision's note, on the check screen ([helpers.md](intent/helpers.md) aim 2); needs U1. V4: a resource can be a PDF or another format.

## Rules

- How work moves (builders, briefs, review, merge, what waits for the owner): `.claude/playbook/workflow.md`. How to read and update this map: the `roadmap` skill. Qwen presets: `fast-coder` for Small, `thinking-coder` for Medium. Split a Large step before you brief it.
- Easy setup, always: a step that adds a dependency, a config value or a job also updates `ops/setup.sh`, so a new owner gets it with no extra step.
- Keep this file and each track file under 60 lines. No story of what was done. Git keeps the history.
