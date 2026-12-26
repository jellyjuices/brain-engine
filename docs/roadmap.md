# Roadmap

Updated 2026-12-26. The map of what is left to build. Each track has one file in [roadmap/](roadmap/) with its "Done when" checks and its steps. Open a track file only when you work on that track. The intent for every part is in [intent/](intent/README.md). When the roadmap and the intent disagree, the intent wins.

## Tracks

| Track                                        | Goal                                                                                                                            | Open steps                         | State                                                                                                        |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| [GO: Goals](roadmap/goals.md)                | A goal keeps the why in view, remembers what the owner hit, and holds related work                                              | none                               | GO1 to GO19 are on `main`. Waits for feedback on the screens                                                 |
| [P: Polish](roadmap/polish.md)               | The owner trusts the app on a low-energy day                                                                                    | P22, P28c to P28i, P29, P30        | P28 part 1 is on `staging`. P28c, P28d and P29 are ready. P22 waits on D. P28i waits on U2e. P30 is in build |
| [S: Sorting](roadmap/sorting.md)             | Sorting happens for the owner, who can see and fix it                                                                           | S5                                 | S5 waits on F                                                                                                |
| [T: Tags](roadmap/tags.md)                   | Light labels across the brain                                                                                                   | T4                                 | T4 waits on C                                                                                                |
| [E: Engine upkeep](roadmap/engine.md)        | No dead code, no skipped or flaky tests                                                                                         | none                               | Every step is built                                                                                          |
| [I: Resources](roadmap/resources.md)         | A file or a pasted text becomes a resource, split like a journal into to-dos and notes, checked in Inbox                        | I7b                                | I7b: all parts but the test waits are on `main`                                                              |
| [X: Outside sources](roadmap/outside.md)     | A link in a line is a reference: the helper pulls it into a stack, then sorts it into to-dos and notes to check                 | X12                                | Waits on Y5d, then P                                                                                         |
| [U: Screens](roadmap/screens.md)             | Each tab does what its intent says                                                                                              | U1, U2a to U2e, U3, U5, U7a to U7i | U1, U2a to U2c, U7a to U7c and U7e are ready. U2e waits on A, U7i on E                                       |
| [R: Remote work](roadmap/remote.md)          | Intake and long jobs from any device, no Claude                                                                                 | R1, R4 to R7                       | R7 is ready. R4 waits on B, R1 on G                                                                          |
| [N: Intake tracks](roadmap/intake-tracks.md) | The first intake starts with work or with the owner, then hands off to the other                                                | N6b1 to N6b5, N8a to N8d           | N6b1, N6b3, N8a and N8d are ready                                                                            |
| [L: Looks](roadmap/looks.md)                 | Each brain can look like its owner's own, with no redesign: a one-time desktop setup helper picks the look, Settings changes it | L6 to L10b                         | L6 and L10a wait on J                                                                                        |
| [M: MCP door](roadmap/door.md)               | The owner's own AI app reaches the brain from anywhere, and only the owner gets in                                              | M4, M5                             | M4 waits on K                                                                                                |
| [W: No domain](roadmap/no-domain.md)         | A new owner reaches the brain with one Cloudflare account and pairs each device with a QR, desktop and menu bar too             | W1, W4, W5a to W5c, W6, W8 to W12  | W5a is ready. W1 waits on H, W5b on L. W8, W11 and W12 wait on A. The pairing check stays off until W8       |
| [UP: Updates](roadmap/update.md)             | A new version reaches every owner with one tap in Settings, and the daily check costs almost nothing                            | UP6, UP7                           | UP6 waits on W4, UP7 on R                                                                                    |
| [Y: Plugins](roadmap/plugins.md)             | One plugin interface anyone can build on. The calendar and Hex come first, each a card to connect in Settings                   | Y5a to Y5d                         | Y5a, Y5b and Y5c are ready                                                                                   |

## Next, in order

1. 0.161.0 is on `main` (owner's yes, 2026-12-24): the home helper's hookup to jelly (R3c) and the mocks. The home server runs it after a restart, and the owner's devices get the app after a deploy.
2. Build the mocks in the group "Approved". J1, K1 and M1 first: the toast above Skip (P28c), the dark intake page (N6b3), the questions by phase (N6b1), the answers route (N8a) and the raw talk (N8d). Then A1, B1, C1, E1 and E2, F1 and T1, which the owner approved with small fixes on 2026-12-26. Their first steps are the offline states (U2a), tags in the text (U7a), room for the keyboard (U7b), words and icons of plugins (Y5a), Hex off (Y5c), the Worker part of Devices (W5a) and To-dos on a wide screen (P28d). Each track file holds the order after that. The owner looks at the last two mocks (A). P28 part 1 is on `staging`, for the next merge into `main`. The live test of the helper is B.
3. Ask finds birthdays and facts: the fix is on `staging` (owner's report, 2026-12-24). P29 (events on Today) and R7 in the next batch. H (Workers VPC check) unblocks W1.
4. After that: X12 (OAuth 2 sign-in) after the Plugins pages (Y5d), then P. Then U1, U3 and U5. Settings (U2e) after A. R1 after G. R4 after B. Then V2.

## For the owner

| #   | Task or choice                                                                                                                                                                                        | Unblocks               |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| A   | Say yes or give feedback on the last two mocks: the new flow on a new device (D1) and the changed drawings in Onboarding (S1, with G1 and H1). Both are in work after the feedback of 2026-12-26      | W8, W11, W12, then W5c |
| E   | Pick where the text under a to-do is kept: lines right under the to-do in the same note (agent pick), or a note of its own that the to-do links to                                                    | U7i                    |
| L   | Pick how the QR is made: one small package (agent pick), or our own code                                                                                                                              | W5b                    |
| B   | Restart the brain server, then ask a question in Find. jelly has a `brain-helper` device since 2026-12-10. If no answer comes, make a new token and run `ops/setup.sh --helper`                       | R4                     |
| C   | Old tags (frontmatter `tags:`): read them as tags, or rewrite them once with `brain migrate`                                                                                                          | T4                     |
| D   | Say where a note can go when it moves                                                                                                                                                                 | P22                    |
| F   | Run the hit-rate check on the real brain                                                                                                                                                              | S5                     |
| G   | Say go for the tunnel check from outside                                                                                                                                                              | R1                     |
| J   | Review [lab.html](design/brand/lab.html) and [setup-helper.html](design/brand/setup-helper.html): the shape sets and softness, the five looks, the setup helper, and yes or no to 3 new font packages | L6 to L10b             |
| K   | Run the door setup script, then connect one AI app to the door                                                                                                                                        | M4, M5                 |
| P   | Sign in to Figma, Slack and Google with OAuth 2, once the X12 sign-in is built                                                                                                                        | X12                    |
| H   | Say go for a test Worker and a Workers VPC service on your Cloudflare account. Nothing live changes                                                                                                   | W1                     |
| O   | After W4: run the new setup and deploy, check the app and voice from outside, then delete the home server's public DNS name                                                                           | W done                 |
| R   | Make the first two releases with `ops/release.sh`, and say which spare machine can test an update                                                                                                     | UP7                    |

## V2

After every track above. V1: the home helper adds the bits of a journal entry about a choice to that decision's note, on the check screen ([helpers.md](intent/helpers.md) aim 2); needs U1. V4: a resource can be a PDF or another format. V5: one target sits under two goals ([goals.md](intent/goals.md)).

## Rules

- How work moves (builders, briefs, review, merge, what waits for the owner): `.claude/playbook/workflow.md`. How to read and update this map: the `roadmap` skill. Qwen presets: `fast-coder` for Small, `thinking-coder` for Medium. Split a Large step before you brief it.
- Easy setup, always: a step that adds a dependency, a config value or a job also updates `ops/setup.sh`, so a new owner gets it with no extra step.
- Keep this file and each track file under 60 lines. No story of what was done. Git keeps the history.
