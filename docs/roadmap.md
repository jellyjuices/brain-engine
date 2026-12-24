# Roadmap

Updated 2026-12-24. The map of what is left to build. Each track has one file in [roadmap/](roadmap/) with its "Done when" checks and its steps. Open a track file only when you work on that track. The intent for every part is in [intent/](intent/README.md). When the roadmap and the intent disagree, the intent wins.

## Tracks

| Track                                        | Goal                                                                                                                            | Open steps              | State                                                                           |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ----------------------- | ------------------------------------------------------------------------------- |
| [GO: Goals](roadmap/goals.md)                | A goal keeps the why in view, remembers what the owner hit, and holds related work                                              | none                    | GO1 to GO19 are on `main`. Waits for feedback on the screens                    |
| [P: Polish](roadmap/polish.md)               | The owner trusts the app on a low-energy day                                                                                    | P22, P28, P29           | P29 (events on Today) is ready. P28 waits on A. P22 waits on D                  |
| [S: Sorting](roadmap/sorting.md)             | Sorting happens for the owner, who can see and fix it                                                                           | S5                      | S5 waits on F                                                                   |
| [T: Tags](roadmap/tags.md)                   | Light labels across the brain                                                                                                   | T4                      | T4 waits on C                                                                   |
| [E: Engine upkeep](roadmap/engine.md)        | No dead code, no skipped or flaky tests                                                                                         | none                    | Every step is built                                                             |
| [I: Resources](roadmap/resources.md)         | A file or a pasted text becomes a resource, split like a journal into to-dos and notes, checked in Inbox                        | I7b                     | I7b: all parts but the test waits are on `main`                                 |
| [X: Outside sources](roadmap/outside.md)     | A link in a line is a reference: the helper pulls it into a stack, then sorts it into to-dos and notes to check                 | X12                     | Waits on P                                                                      |
| [U: Screens](roadmap/screens.md)             | Each tab does what its intent says                                                                                              | U1 to U3, U5, U7        | U7 waits on I. U2 waits on A                                                    |
| [R: Remote work](roadmap/remote.md)          | Intake and long jobs from any device, no Claude                                                                                 | R1, R4 to R7            | R7 is ready. R4 waits on B, R1 on G                                             |
| [N: Intake tracks](roadmap/intake-tracks.md) | The first intake starts with work or with the owner, then hands off to the other                                                | N6b, N8                 | N6b, N8 wait on A                                                               |
| [L: Looks](roadmap/looks.md)                 | Each brain can look like its owner's own, with no redesign: a one-time desktop setup helper picks the look, Settings changes it | L6 to L10b              | L6 and L10a wait on J                                                           |
| [M: MCP door](roadmap/door.md)               | The owner's own AI app reaches the brain from anywhere, and only the owner gets in                                              | M4, M5                  | M4 waits on K                                                                   |
| [W: No domain](roadmap/no-domain.md)         | A new owner reaches the brain with one Cloudflare account and pairs each device with a QR, desktop and menu bar too             | W1, W4 to W6, W8 to W12 | W1 waits on H. The pairing check stays off until W8. W5, W8, W11, W12 wait on A |
| [UP: Updates](roadmap/update.md)             | A new version reaches every owner with one tap in Settings, and the daily check costs almost nothing                            | UP6, UP7                | UP6 waits on W4, UP7 on R                                                       |
| [Y: Plugins](roadmap/plugins.md)             | One plugin interface anyone can build on. The calendar and Hex come first, each with a switch and setup in Settings             | Y3, Y5                  | Y3 waits on A. Y5 comes after it                                                |

## Next, in order

1. 0.160.0 is on `main` (2026-12-24). The home server runs it, and the real brain's settings are in `.brain/settings.json`. The app on the owner's devices gets it after a deploy.
2. The mocks for Y3, U2, W5, W8, W11, W12, N6b, N8 and P28 are on `staging` and wait on A. The home helper's hookup to jelly (R3c) is on `staging` too. It waits for the owner's yes to merge into `main`, then B.
3. P29 (events on Today) and R7 in the next batch. H (Workers VPC check) unblocks W1.
4. After that: X12 (OAuth 2 sign-in) after the Y3 mock, then P. Then U1, U3 and U5. U7 after I. R1 after G. R4 after B. Y5 after the Y3 mock and Y4. Then V2.

## For the owner

| #   | Task or choice                                                                                                                                                                                                                                                        | Unblocks                               |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| A   | Check the mocks in Storybook, group Mocks: Plugins (A1), Brain tab (B1), Settings page (C1), Pairing (D1), Devices (F1), Use it on your phone (G1), Who runs your intake (H1), Intake track (J1), Growth (K1), Layout choices (M1 to R1). Pick N1 or N2, and Q1 or Q2 | Y3, U2, W5, W8, W11, W12, N6b, N8, P28 |
| B   | After the merge into `main`: make a jelly token, run `ops/setup.sh --helper`, then ask a question in Find                                                                                                                                                             | R4                                     |
| C   | Old tags (frontmatter `tags:`): read them as tags, or rewrite them once with `brain migrate`                                                                                                                                                                          | T4                                     |
| D   | Say where a note can go when it moves                                                                                                                                                                                                                                 | P22                                    |
| F   | Run the hit-rate check on the real brain                                                                                                                                                                                                                              | S5                                     |
| G   | Say go for the tunnel check from outside                                                                                                                                                                                                                              | R1                                     |
| J   | Review [lab.html](design/brand/lab.html) and [setup-helper.html](design/brand/setup-helper.html): the shape sets and softness, the five looks, the setup helper, and yes or no to 3 new font packages                                                                 | L6 to L10b                             |
| K   | Run the door setup script, then connect one AI app to the door                                                                                                                                                                                                        | M4, M5                                 |
| P   | Sign in to Figma, Slack and Google with OAuth 2, once the X12 sign-in is built                                                                                                                                                                                        | X12                                    |
| I   | Pick one editor way: read [editor-audit.md](design/editor-audit.md), then the stories in Mocks / Editor pages (E1 one editor page, E2 one edit sheet, E3 edit in place). Agent pick: E1                                                                               | U7                                     |
| H   | Say go for a test Worker and a Workers VPC service on your Cloudflare account. Nothing live changes                                                                                                                                                                   | W1                                     |
| O   | After W4: run the new setup and deploy, check the app and voice from outside, then delete the home server's public DNS name                                                                                                                                           | W done                                 |
| R   | Make the first two releases with `ops/release.sh`, and say which spare machine can test an update                                                                                                                                                                     | UP7                                    |

## V2

After every track above. V1: the home helper adds the bits of a journal entry about a choice to that decision's note, on the check screen ([helpers.md](intent/helpers.md) aim 2); needs U1. V4: a resource can be a PDF or another format. V5: one target sits under two goals ([goals.md](intent/goals.md)).

## Rules

- How work moves (builders, briefs, review, merge, what waits for the owner): `.claude/playbook/workflow.md`. How to read and update this map: the `roadmap` skill. Qwen presets: `fast-coder` for Small, `thinking-coder` for Medium. Split a Large step before you brief it.
- Easy setup, always: a step that adds a dependency, a config value or a job also updates `ops/setup.sh`, so a new owner gets it with no extra step.
- Keep this file and each track file under 60 lines. No story of what was done. Git keeps the history.
