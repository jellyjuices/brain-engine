# Roadmap

Updated 2026-12-18. The map of what is left to build. Each track has one file in [roadmap/](roadmap/) with its "Done when" checks and its steps. Open a track file only when you work on that track. The intent for every part is in [intent/](intent/README.md). When the roadmap and the intent disagree, the intent wins.

## Tracks

| Track                                        | Goal                                                                                                                            | Open steps                     | State                                                                                                   |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------- |
| [P: Polish](roadmap/polish.md)               | The owner trusts the app on a low-energy day                                                                                    | P5, P22 to P27                 | P5 and P22 wait on D and E. P24 to P27 queued 2026-12-18 (P25 is `p25a` then `p25`). P23 ready          |
| [S: Sorting](roadmap/sorting.md)             | Sorting happens for the owner, who can see and fix it                                                                           | S5, S6b, S7                    | S6 on `staging` (Opus). S7 queued after E22. S6b ready. S5 waits on F                                   |
| [T: Tags](roadmap/tags.md)                   | Light labels across the brain                                                                                                   | T4, T5                         | T5 queued 2026-12-18. T4 waits on C                                                                     |
| [E: Engine upkeep](roadmap/engine.md)        | No dead code, no skipped or flaky tests                                                                                         | E11, E16, E17, E19, E21 to E28 | E21 on `staging`. E22 queued 2026-12-18. E23 to E27 after it. E17, E28 need new briefs. E11 waits on U6 |
| [I: Resources](roadmap/resources.md)         | A file or a pasted text becomes a resource, split like a journal into to-dos and notes, checked in Inbox                        | I7b, I8                        | I7b1, I7b2, I7b4 on `main`. Their test fix is on `staging`. I8 next                                     |
| [Q: Ask the brain](roadmap/query.md)         | Find by words or a question; see how a subject changed and where the records differ from what the owner thinks                  | Q4, Q6, Q7, Q9, Q10b, Q12      | `q6a` test fix and `q9a` (Opus) on `staging`. 15 app steps (Q4 to Q12, split) queued 2026-12-18         |
| [X: Outside sources](roadmap/outside.md)     | A link in a line is a reference: the helper pulls it into a stack, then sorts it into to-dos and notes to check                 | X12                            | Waits on P                                                                                              |
| [U: Screens](roadmap/screens.md)             | Each tab does what its intent says                                                                                              | U1 to U3, U5 to U8             | Editor mocks and target research on `staging`. U7 waits on I, U8 on L. U2 needs a mock                  |
| [R: Remote work](roadmap/remote.md)          | Intake and long jobs from any device, no Claude                                                                                 | R1, R3c, R4, R5, R6            | Waits on A and G                                                                                        |
| [N: Intake tracks](roadmap/intake-tracks.md) | The first intake starts with work or with the owner, then hands off to the other                                                | N4, N6 to N8, N10, N11         | `n10c` test fix on `staging`. N4 and N10d on `staging` (Opus, 2026-12-17). N6b, N8 need mocks           |
| [L: Looks](roadmap/looks.md)                 | Each brain can look like its owner's own, with no redesign: a one-time desktop setup helper picks the look, Settings changes it | L6 to L10b                     | L6 and L10a wait on J                                                                                   |
| [M: MCP door](roadmap/door.md)               | The owner's own AI app reaches the brain from anywhere, and only the owner gets in                                              | M4, M5                         | M4 waits on K                                                                                           |
| [W: No domain](roadmap/no-domain.md)         | A new owner reaches the brain with one Cloudflare account and pairs each device with a QR, desktop and menu bar too             | W1 to W12                      | W1 waits on H. W2, W3, W7 ready. W5, W8, W11, W12 need mocks                                            |
| [UP: Updates](roadmap/update.md)             | A new version reaches every owner with one tap in Settings, and the daily check costs almost nothing                            | UP1 to UP6                     | UP1 to UP3 ready. UP5 needs a mock                                                                      |
| [VA: Voice audio](roadmap/voice-audio.md)    | A spoken journal entry keeps its recording, and the entry page plays it first                                                   | VA5, VA6                       | Recording view and routes on `main` (0.145.0). VA5 queued 2026-12-18. VA6 after it                      |
| [Y: Plugins](roadmap/plugins.md)             | One plugin interface anyone can build on. The calendar and Hex come first, each with a switch and setup in Settings             | Y3 to Y6                       | Y4d is on `main`. `y4e1` to `y4e4` queued 2026-12-18. Y3 needs a mock. Y6 after Y4e                     |

## Next, in order

1. A failed Qwen step goes to Claude on Opus, or to a larger thinking Qwen overnight (owner, 2026-12-17). N4, N10d, Q9a and E21 are on `staging`. P24, T5, E22, `va5-entry-player` and `y4e1` to `y4e4` failed again on the jelly config error and are queued for the night of 2026-12-18, with P25 to P27 and the 15 Ask app steps (`q4b` to `q12b`): land them. S6 is on `staging` (Opus). S7 is queued after E22. S6b (a full add with an inline date is a to-do) goes in the next queue. `n6a` is too big for Qwen: split it or give it to Opus, then `n7a`, `n7c`, `n7b`. `file-results.test.tsx` failed once in a full app run and passes alone (flaky). Write briefs for P23, E17, E28 and E23 to E27. Tidy after Ask lands: the unused `copy.ask` words `lines`, `toFind`, `askOffBody`, `notNow`, `viewIn`. A Claude builder runs on Opus.
2. Voice audio ([VA](roadmap/voice-audio.md)): VA6 (delete the mocks) after VA5 lands.
3. The Y3, U2, N6b and N8 mocks with `design-mock`. H (Workers VPC check) unblocks W1; W2 and W3 go to Qwen in the next queue.
4. After that: E16 (never-subject words) on Qwen. E19 (settings out of `me/`) after N7b. X12 (OAuth 2 sign-in) after the Y3 mock, then P. Then U1, U3 and U5. U7 after I, U8 after L. R1 after G. R4 after A. Y5 after the Y3 mock and Y4. U6, goals rethought, last. Then V2.

## For the owner

| #   | Task or choice                                                                                                                                                                                        | Unblocks   |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| A   | Local model setup: another agent builds it. When it is done, give the harness and model details                                                                                                       | R4, R3c    |
| C   | Old tags (frontmatter `tags:`): read them as tags, or rewrite them once with `brain migrate`                                                                                                          | T4         |
| D   | Say where a note can go when it moves                                                                                                                                                                 | P22        |
| E   | List what looks off on a small screen                                                                                                                                                                 | P5         |
| F   | Run the hit-rate check on the real brain                                                                                                                                                              | S5         |
| G   | Say go for the tunnel check from outside                                                                                                                                                              | R1         |
| J   | Review [lab.html](design/brand/lab.html) and [setup-helper.html](design/brand/setup-helper.html): the shape sets and softness, the five looks, the setup helper, and yes or no to 3 new font packages | L6 to L10b |
| K   | Run the door setup script, then connect one AI app to the door                                                                                                                                        | M4, M5     |
| P   | Sign in to Figma, Slack and Google with OAuth 2, once the X12 sign-in is built                                                                                                                        | X12        |
| B   | Say yes to merge `staging` into `main`: N4, N10d, Q9a, E21, S6, the dependency updates, the editor mocks and the i7b4, n10c and q6a test fixes                                                        | `main`     |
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
