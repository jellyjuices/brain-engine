# Roadmap

Updated 2026-12-23. The map of what is left to build. Each track has one file in [roadmap/](roadmap/) with its "Done when" checks and its steps. Open a track file only when you work on that track. The intent for every part is in [intent/](intent/README.md). When the roadmap and the intent disagree, the intent wins.

## Tracks

| Track                                        | Goal                                                                                                                            | Open steps           | State                                                                                              |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | -------------------- | -------------------------------------------------------------------------------------------------- |
| [GO: Goals](roadmap/goals.md)                | A goal keeps the why in view, remembers what the owner hit, and holds related work                                              | GO11-GO15, GO17-GO18 | In build with Claude. GO1 to GO10 and GO16 are on `staging`. GO11, GO12, GO13 and GO17 run         |
| [P: Polish](roadmap/polish.md)               | The owner trusts the app on a low-energy day                                                                                    | P5, P22, P23, P24    | P5 waits on E, P22 on D. P23 ready. P24 is on `staging`, reviewed                                  |
| [S: Sorting](roadmap/sorting.md)             | Sorting happens for the owner, who can see and fix it                                                                           | S5, S6b, S7          | S6b and S7 are on `staging`. S5 waits on F                                                         |
| [T: Tags](roadmap/tags.md)                   | Light labels across the brain                                                                                                   | T4, T5               | T5 is on `staging`. T4 waits on C                                                                  |
| [E: Engine upkeep](roadmap/engine.md)        | No dead code, no skipped or flaky tests                                                                                         | E16, E19, E22 to E29 | E22 is on `staging`. E23 to E27 are next. E28, E29 need a brief.                                   |
| [I: Resources](roadmap/resources.md)         | A file or a pasted text becomes a resource, split like a journal into to-dos and notes, checked in Inbox                        | I7b                  | I7b: all parts but the test waits are on `main`                                                    |
| [Q: Ask the brain](roadmap/query.md)         | Find by words or a question; see how a subject changed and where the records differ from what the owner thinks                  | Q13                  | Every app step is on `main`. Q13 (live check) waits on a deploy                                    |
| [X: Outside sources](roadmap/outside.md)     | A link in a line is a reference: the helper pulls it into a stack, then sorts it into to-dos and notes to check                 | X12                  | Waits on P                                                                                         |
| [U: Screens](roadmap/screens.md)             | Each tab does what its intent says                                                                                              | U1 to U3, U5, U7     | U7 waits on I. U2 needs a mock.                                                                    |
| [R: Remote work](roadmap/remote.md)          | Intake and long jobs from any device, no Claude                                                                                 | R1, R3c, R4, R5, R6  | Waits on A and G                                                                                   |
| [N: Intake tracks](roadmap/intake-tracks.md) | The first intake starts with work or with the owner, then hands off to the other                                                | N6b, N7, N8, N11     | N7 and N7b are on `staging`. N6b, N8 need mocks. N11 ready                                         |
| [L: Looks](roadmap/looks.md)                 | Each brain can look like its owner's own, with no redesign: a one-time desktop setup helper picks the look, Settings changes it | L6 to L10b           | L6 and L10a wait on J                                                                              |
| [M: MCP door](roadmap/door.md)               | The owner's own AI app reaches the brain from anywhere, and only the owner gets in                                              | M4, M5               | M4 waits on K                                                                                      |
| [W: No domain](roadmap/no-domain.md)         | A new owner reaches the brain with one Cloudflare account and pairs each device with a QR, desktop and menu bar too             | W1, W3 to W12        | W1 waits on H. W3 and W7 are on `staging`, pairing check off until W8. W5, W8, W11, W12 need mocks |
| [UP: Updates](roadmap/update.md)             | A new version reaches every owner with one tap in Settings, and the daily check costs almost nothing                            | UP6 to UP8           | UP1 to UP5 are on `staging`. UP6 waits on W4. UP7 (first real update) waits on R. UP8 ready        |
| [Y: Plugins](roadmap/plugins.md)             | One plugin interface anyone can build on. The calendar and Hex come first, each with a switch and setup in Settings             | Y3 to Y6             | Y4d and Y4e are on `main`. Y3 needs a mock. Y6 ready                                               |

## Next, in order

1. **Goals and Updates now** (owner, 2026-12-23: two tracks at once, on Opus and Sonnet): the rest of [GO](roadmap/goals.md) and [UP](roadmap/update.md) by their Needs. Goals goes into `main` in one merge, with the migration. The owner pushes after that. A mock does not hold a build in this cycle: the owner gives feedback after.
2. Sonnet builders (owner, 2026-12-21, this cycle) put P24, T5, E22, W3, W7, S6b, S7, all of N7 and the Mocks / Targets stories (T0 to T8) on `staging`. The owner approved the merge into `main` (2026-12-21, version 0.153.0). Next, send Y6, P23, E28, E29, E23 to E27 and UP1 to UP3.
3. The Y3, U2, N6b and N8 mocks, with `design-mock`. H (Workers VPC check) unblocks W1.
4. After that: E16 (never-subject words) on Qwen. E19 (settings out of `me/`) after N7b. X12 (OAuth 2 sign-in) after the Y3 mock, then P. Then U1, U3 and U5. U7 after I. R1 after G. R4 after A. Y5 after the Y3 mock and Y4. Then V2.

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
| I   | Pick one editor way: read [editor-audit.md](design/editor-audit.md), then the stories in Mocks / Editor pages (E1 one editor page, E2 one edit sheet, E3 edit in place). Agent pick: E1               | U7         |
| H   | Say go for a test Worker and a Workers VPC service on your Cloudflare account. Nothing live changes                                                                                                   | W1         |
| O   | After W4: run the new setup and deploy, check the app and voice from outside, then delete the home server's public DNS name                                                                           | W done     |
| R   | Make the first two releases with `ops/release.sh`, and say which spare machine can test an update                                                                                                     | UP7        |
| Q   | When GO18 lands: read what `brain migrate goals` would change in your brain, then say go. Do this before you deploy                                                                                   | GO done    |

## V2

After every track above. V1: the home helper adds the bits of a journal entry about a choice to that decision's note, on the check screen ([helpers.md](intent/helpers.md) aim 2); needs U1. V4: a resource can be a PDF or another format. V5: one target sits under two goals ([goals.md](intent/goals.md)).

## Rules

- How work moves (builders, briefs, review, merge, what waits for the owner): `.claude/playbook/workflow.md`. How to read and update this map: the `roadmap` skill. Qwen presets: `fast-coder` for Small, `thinking-coder` for Medium. Split a Large step before you brief it.
- Easy setup, always: a step that adds a dependency, a config value or a job also updates `ops/setup.sh`, so a new owner gets it with no extra step.
- Keep this file and each track file under 60 lines. No story of what was done. Git keeps the history.
