# Roadmap

Updated 2026-12-29. The map of what is left to build. Each track has one file in [roadmap/](roadmap/) with its "Done when" checks and its steps. Open a track file only when you work on that track. The intent for every part is in [intent/](intent/README.md). When the roadmap and the intent disagree, the intent wins.

## Tracks

| Track                                        | Goal                                                                                                                            | Open steps                                              | State                                                     |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | --------------------------------------------------------- |
| [GO: Goals](roadmap/goals.md)                | A goal keeps the why in view, remembers what the owner hit, and holds related work                                              | none                                                    | GO1 to GO19 are on `main`                                 |
| [P: Polish](roadmap/polish.md)               | The owner trusts the app on a low-energy day                                                                                    | P22, P28g, P28i                                         | P28g is ready. P28i waits on P28g. P22 waits on D         |
| [S: Sorting](roadmap/sorting.md)             | Sorting happens for the owner, who can see and fix it                                                                           | none                                                    | Every step is built                                       |
| [T: Tags](roadmap/tags.md)                   | Light labels across the brain                                                                                                   | T4                                                      | T4 waits on C                                             |
| [E: Engine upkeep](roadmap/engine.md)        | No dead code, no skipped or flaky tests                                                                                         | E31                                                     | E31 is ready: two tests fail now and then in a full run   |
| [I: Resources](roadmap/resources.md)         | A file or a pasted text becomes a resource, split like a journal into to-dos and notes, checked in Inbox                        | I7b                                                     | I7b: all parts but the test waits are on `main`           |
| [X: Outside sources](roadmap/outside.md)     | A link in a line is a reference: the helper pulls it into a stack, then sorts it into to-dos and notes to check                 | X12                                                     | X12 is ready. Then P                                      |
| [U: Screens](roadmap/screens.md)             | Each tab does what its intent says                                                                                              | U1, U2l, U2q, U3, U5, U7i to U7k                        | U1, U2l, U2q, U7j and U7k are ready. U7i waits on E       |
| [R: Remote work](roadmap/remote.md)          | Intake and long jobs from any device, no Claude                                                                                 | R4 to R6                                                | R4 is ready. Split it before a brief                      |
| [N: Intake tracks](roadmap/intake-tracks.md) | The first intake starts with work or with the owner, then hands off to the other                                                | N9                                                      | N9 is ready                                               |
| [L: Looks](roadmap/looks.md)                 | Each brain can look like its owner's own, with no redesign: a one-time desktop setup helper picks the look, Settings changes it | L6 to L10b                                              | L6 and L10a wait on J                                     |
| [M: MCP door](roadmap/door.md)               | The owner's own AI app reaches the brain from anywhere, and only the owner gets in                                              | M4, M5                                                  | M4 waits on K, M5 on M4, W6, W11f and W12c                |
| [W: No domain](roadmap/no-domain.md)         | A new owner reaches the brain with one Cloudflare account and pairs each device with a QR, desktop and menu bar too             | W1, W4b, W5d, W6, W10, W11b to W11d, W11f, W14a to W14g | W5d, W14a and W14b are ready. W1 waits on H, and W10 on T |
| [UP: Updates](roadmap/update.md)             | A new version reaches every owner with one tap in Settings, and the daily check costs almost nothing                            | UP6, UP7, UP8                                           | UP6 waits on W4a, UP7 on R. UP8 is ready                  |
| [Y: Plugins](roadmap/plugins.md)             | One plugin interface anyone can build on. The calendar and Hex come first, each a card to connect in Settings                   | Y5f to Y5h                                              | Y5f and Y5g are ready. Y5h waits on X12                   |

## Next, in order

1. 0.170.0 is on `main` (2026-12-28), after 0.168.0 and 0.169.0 on the same day. Together they hold the approved mocks but for the wide Brain and Settings pages, the Sensitive words pages and what waits on the owner. The home server runs it after a restart. The owner's devices get the app after a deploy. An existing brain gets the notes folder hook from `ops/setup.sh --update`.
2. Next: the Sensitive words pages (U2l), Brain and notes on a wide screen (P28g), then Settings on a wide screen (P28i), which deletes the T1, B1, E1 and E2 mocks. Small steps: W5d, U2q, U7j, U7k, N9, Y5f, Y5g, UP8. Delete the K1 and J1 mocks with `git rm` (the owner said yes on 2026-12-28). Then R4 after a split, and U1.
3. H (Workers VPC check) unblocks W1, and with it W11b to W11d and W4b.
4. Lock everything on the way (W14a to W14g, the owner asked on 2026-12-29). The mock (W14a) and the shared lock code (W14b) can start now.
5. After that: X12 (OAuth 2 sign-in), then P. Then U1, U3 and U5. R4 after a split. Then V2.

## For the owner

| #   | Task or choice                                                                                                                                                                                                                                                                 | Unblocks   |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- |
| E   | Pick where the text under a to-do is kept: lines right under the to-do in the same note (agent pick), or a note of its own that the to-do links to                                                                                                                             | U7i        |
| C   | Old tags (frontmatter `tags:`): read them as tags, or rewrite them once with `brain migrate`                                                                                                                                                                                   | T4         |
| D   | Say where a note can go when it moves                                                                                                                                                                                                                                          | P22        |
| J   | Review [lab.html](design/brand/lab.html) and [setup-helper.html](design/brand/setup-helper.html): the shape sets and softness, the five looks, the setup helper, and yes or no to 3 new font packages                                                                          | L6 to L10b |
| K   | Run the door setup script, then connect one AI app to the door                                                                                                                                                                                                                 | M4, M5     |
| P   | Sign in to Figma, Slack and Google with OAuth 2, once the X12 sign-in is built                                                                                                                                                                                                 | X12        |
| H   | Say go for a test Worker and a Workers VPC service on your Cloudflare account. Nothing live changes                                                                                                                                                                            | W1         |
| O   | After W4b: run the new setup and deploy, check the app and voice from outside, then delete the home server's public DNS name                                                                                                                                                   | W done     |
| R   | Make the first two releases with `ops/release.sh`, and say which spare machine can test an update                                                                                                                                                                              | UP7        |
| T   | Menu bar app: pick the shortcut (agent pick: Control + Option + B), the page the popover opens on (agent pick: the page you left), and start at login (agent pick: yes). The choices are at the end of "Desktop and menu bar" in [no-domain-spec.md](design/no-domain-spec.md) | W10        |
| U   | Read the new words that no mock holds, in the app after a deploy: Link an agent, the first setup, the Privacy page, the Plugins pages, a locked note in the app. Each track file names them                                                                                    | none       |

## V2

After every track above. V1: the home helper adds the bits of a journal entry about a choice to that decision's note, on the check screen ([helpers.md](intent/helpers.md) aim 2); needs U1. V4: a resource can be a PDF or another format. V5: one target sits under two goals ([goals.md](intent/goals.md)).

## Rules

- How work moves (builders, briefs, review, merge, what waits for the owner): `.claude/playbook/workflow.md`. How to read and update this map: the `roadmap` skill. Qwen presets: `fast-coder` for Small, `thinking-coder` for Medium. Split a Large step before you brief it.
- Easy setup, always: a step that adds a dependency, a config value or a job also updates `ops/setup.sh`, so a new owner gets it with no extra step.
- Keep this file and each track file under 60 lines. No story of what was done. Git keeps the history.
