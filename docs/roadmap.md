# Roadmap

Updated 2026-12-28. The map of what is left to build. Each track has one file in [roadmap/](roadmap/) with its "Done when" checks and its steps. Open a track file only when you work on that track. The intent for every part is in [intent/](intent/README.md). When the roadmap and the intent disagree, the intent wins.

## Tracks

| Track                                        | Goal                                                                                                                            | Open steps                                                  | State                                                                                                     |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| [GO: Goals](roadmap/goals.md)                | A goal keeps the why in view, remembers what the owner hit, and holds related work                                              | none                                                        | GO1 to GO19 are on `main`                                                                                 |
| [P: Polish](roadmap/polish.md)               | The owner trusts the app on a low-energy day                                                                                    | P22, P28g, P28i                                             | P28g waits on U2d and U7g. P28i waits on P28g. P22 waits on D                                             |
| [S: Sorting](roadmap/sorting.md)             | Sorting happens for the owner, who can see and fix it                                                                           | none                                                        | Every step is built                                                                                       |
| [T: Tags](roadmap/tags.md)                   | Light labels across the brain                                                                                                   | T4                                                          | T4 waits on C                                                                                             |
| [E: Engine upkeep](roadmap/engine.md)        | No dead code, no skipped or flaky tests                                                                                         | E30                                                         | E30 is ready: the app flows move into lib (owner, 2026-12-28)                                             |
| [I: Resources](roadmap/resources.md)         | A file or a pasted text becomes a resource, split like a journal into to-dos and notes, checked in Inbox                        | I7b                                                         | I7b: all parts but the test waits are on `main`                                                           |
| [X: Outside sources](roadmap/outside.md)     | A link in a line is a reference: the helper pulls it into a stack, then sorts it into to-dos and notes to check                 | X12                                                         | Waits on Y5d, then P                                                                                      |
| [U: Screens](roadmap/screens.md)             | Each tab does what its intent says                                                                                              | U1, U2b, U2d, U2h to U2n, U3, U5, U7d, U7f to U7i           | U1, U2b, U2h, U2i, U7d and U7f are ready. U7i waits on E                                                  |
| [R: Remote work](roadmap/remote.md)          | Intake and long jobs from any device, no Claude                                                                                 | R4 to R6                                                    | R4 is ready. Split it before a brief                                                                      |
| [N: Intake tracks](roadmap/intake-tracks.md) | The first intake starts with work or with the owner, then hands off to the other                                                | N6b5                                                        | N6b5 is ready                                                                                             |
| [L: Looks](roadmap/looks.md)                 | Each brain can look like its owner's own, with no redesign: a one-time desktop setup helper picks the look, Settings changes it | L6 to L10b                                                  | L6 and L10a wait on J                                                                                     |
| [M: MCP door](roadmap/door.md)               | The owner's own AI app reaches the brain from anywhere, and only the owner gets in                                              | M4, M5                                                      | M4 waits on K, M5 on M4, W6, W11f and W12c                                                                |
| [W: No domain](roadmap/no-domain.md)         | A new owner reaches the brain with one Cloudflare account and pairs each device with a QR, desktop and menu bar too             | W1, W4b, W5c, W6, W9, W10, W11b to W11d, W11f, W12d to W13b | W12d, W13a, W5c and W9 are ready. W1 waits on H, W11b and W6 on W1. The pairing check stays off until W5c |
| [UP: Updates](roadmap/update.md)             | A new version reaches every owner with one tap in Settings, and the daily check costs almost nothing                            | UP6, UP7                                                    | UP6 waits on W4a, UP7 on R                                                                                |
| [Y: Plugins](roadmap/plugins.md)             | One plugin interface anyone can build on. The calendar and Hex come first, each a card to connect in Settings                   | Y5d, Y5e                                                    | Y5d and Y5e are ready                                                                                     |

## Next, in order

1. 0.168.0 is on `main` (2026-12-28): Link an agent, devices on the home server, the rest of a new device, speak an answer, old and new in a note, Inbox, Goals and Search on a wide screen, the editor routes, plugin keys and a win with no goal. The home server runs it after a restart. The owner's devices get the app after a deploy.
2. Move the app flows into `lib` (E30). Then build the next mocks in the group "Approved": Linked agent in Settings and the first setup (W12d, W13a), the Devices pages (W5c), phases and tracks (N6b5), the Brain tab lists and Wins (U2b, U2d), locked notes (U2i), the edit page and the edit sheet (U7d, U7f), the Privacy page (U2h, U2m). Each track file holds the order after that.
3. H (Workers VPC check) unblocks W1, and with it W11b to W11d and W4b.
4. After that: X12 (OAuth 2 sign-in) after the Plugins pages (Y5d), then P. Then U1, U3 and U5. R4 after a split. Then V2.

## For the owner

| #   | Task or choice                                                                                                                                                                                        | Unblocks     |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| E   | Pick where the text under a to-do is kept: lines right under the to-do in the same note (agent pick), or a note of its own that the to-do links to                                                    | U7i          |
| C   | Old tags (frontmatter `tags:`): read them as tags, or rewrite them once with `brain migrate`                                                                                                          | T4           |
| D   | Say where a note can go when it moves                                                                                                                                                                 | P22          |
| J   | Review [lab.html](design/brand/lab.html) and [setup-helper.html](design/brand/setup-helper.html): the shape sets and softness, the five looks, the setup helper, and yes or no to 3 new font packages | L6 to L10b   |
| K   | Run the door setup script, then connect one AI app to the door                                                                                                                                        | M4, M5       |
| P   | Sign in to Figma, Slack and Google with OAuth 2, once the X12 sign-in is built                                                                                                                        | X12          |
| H   | Say go for a test Worker and a Workers VPC service on your Cloudflare account. Nothing live changes                                                                                                   | W1           |
| O   | After W4b: run the new setup and deploy, check the app and voice from outside, then delete the home server's public DNS name                                                                          | W done       |
| R   | Make the first two releases with `ops/release.sh`, and say which spare machine can test an update                                                                                                     | UP7          |
| S   | Say yes or no: may an agent delete a mock file after its page is built. Your rules block `rm` today. The K1 mock waits                                                                                | mock deletes |

## V2

After every track above. V1: the home helper adds the bits of a journal entry about a choice to that decision's note, on the check screen ([helpers.md](intent/helpers.md) aim 2); needs U1. V4: a resource can be a PDF or another format. V5: one target sits under two goals ([goals.md](intent/goals.md)).

## Rules

- How work moves (builders, briefs, review, merge, what waits for the owner): `.claude/playbook/workflow.md`. How to read and update this map: the `roadmap` skill. Qwen presets: `fast-coder` for Small, `thinking-coder` for Medium. Split a Large step before you brief it.
- Easy setup, always: a step that adds a dependency, a config value or a job also updates `ops/setup.sh`, so a new owner gets it with no extra step.
- Keep this file and each track file under 60 lines. No story of what was done. Git keeps the history.
