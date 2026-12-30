# Roadmap

Updated 2026-12-29. The map of what is left to build. Each track has one file in [roadmap/](roadmap/) with its "Done when" checks and its steps. Open a track file only when you work on that track. The intent for every part is in [intent/](intent/README.md). When the roadmap and the intent disagree, the intent wins.

## Tracks

| Track                                    | Goal                                                                                                                            | Open steps                                              | State                                                     |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | --------------------------------------------------------- |
| [P: Polish](roadmap/polish.md)           | The owner trusts the app on a low-energy day                                                                                    | P22                                                     | P22 waits on its mock (Q1)                                |
| [E: Engine upkeep](roadmap/engine.md)    | No dead code, no skipped or flaky tests                                                                                         | none                                                    | Done. The file stays for new upkeep steps                 |
| [X: Outside sources](roadmap/outside.md) | A link in a line is a reference: the helper pulls it into a stack, then sorts it into to-dos and notes to check                 | X12                                                     | The sign-in is built. X12 waits on owner task P           |
| [U: Screens](roadmap/screens.md)         | Each tab does what its intent says                                                                                              | U1, U2l, U2q, U3, U5, U7i to U7k                        | U1, U2l, U2q, U7j and U7k are ready. U7i waits on E       |
| [R: Remote work](roadmap/remote.md)      | Intake and long jobs from any device, no Claude                                                                                 | R4 to R6                                                | R4 is ready. Split it before a brief                      |
| [L: Looks](roadmap/looks.md)             | Each brain can look like its owner's own, with no redesign: a one-time desktop setup helper picks the look, Settings changes it | L6 to L10b                                              | L6 and L10a wait on J                                     |
| [M: MCP door](roadmap/door.md)           | The owner's own AI app reaches the brain from anywhere, and only the owner gets in                                              | M4, M5                                                  | M4 waits on K, M5 on M4, W6, W11f and W12c                |
| [W: No domain](roadmap/no-domain.md)     | A new owner reaches the brain with one Cloudflare account and pairs each device with a QR, desktop and menu bar too             | W1, W4b, W5d, W6, W10, W11b to W11d, W11f, W14a to W14g | W5d, W14a and W14b are ready. W1 waits on H, and W10 on T |
| [UP: Updates](roadmap/update.md)         | A new version reaches every owner with one tap in Settings, and the daily check costs almost nothing                            | UP6, UP7, UP8                                           | UP6 waits on W4a, UP7 on R. UP8 is ready                  |

## Next, in order

1. 0.171.0 is on `main` (2026-12-29), with Wave 1 and Wave 2. The home server runs it after a restart (`brain kill`, then `brain serve`). The owner's devices get the app after a deploy. The owner restarted it and ran `brain migrate tags --write` (2026-12-29, 21 notes).
2. Close whole tracks, one wave at a time (owner, 2026-12-29). No step from a later wave starts before the wave in front is done.
3. Wave 1 and Wave 2 are done (2026-12-29): Goals, Sorting, Intake tracks, Resources, Tags and Plugins are closed, and Engine upkeep has no open step. Left: the real check of the sign-in (X12, after owner task P) and Move a note (P22, after D and a mock).
4. Wave 3, one track at a time: W (the lock W14a to W14g first; H unblocks W1, W11b to W11d and W4b), then UP, M, U (U2l first; delete the K1 and J1 mocks with `git rm`, owner yes 2026-12-28), R (split R4 first), L. Then V2.

## For the owner

| #   | Task or choice                                                                                                                                                                                                                                                                                                      | Unblocks   |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| Q1  | Review the mock "Mocks/Move a note" in Storybook (`npm run storybook`). Agent picks to check: the current folder shows with a tick; a pick moves at once, with Undo and no confirm; the type changes with the folder; a name already in the new folder stops the move; only notes in the 7 subject folders get Move | P22        |
| E   | Pick where the text under a to-do is kept: lines right under the to-do in the same note (agent pick), or a note of its own that the to-do links to                                                                                                                                                                  | U7i        |
| J   | Review [lab.html](design/brand/lab.html) and [setup-helper.html](design/brand/setup-helper.html): the shape sets and softness, the five looks, the setup helper, and yes or no to 3 new font packages                                                                                                               | L6 to L10b |
| K   | Run the door setup script, then connect one AI app to the door                                                                                                                                                                                                                                                      | M4, M5     |
| P   | After the merge: in the home server's browser, open each plugin page and tap Connect for Figma, Slack and Google. Add a link, check the helper reads it, then tap Disconnect. Slack needs `SLACK_CLIENT_ID` and `SLACK_CLIENT_SECRET`, Google needs `GOOGLE_MCP_URL`                                                | X12        |
| H   | Say go for a test Worker and a Workers VPC service on your Cloudflare account. Nothing live changes                                                                                                                                                                                                                 | W1         |
| O   | After W4b: run the new setup and deploy, check the app and voice from outside, then delete the home server's public DNS name                                                                                                                                                                                        | W done     |
| R   | Make the first two releases with `ops/release.sh`, and say which spare machine can test an update                                                                                                                                                                                                                   | UP7        |
| T   | Menu bar app: pick the shortcut (agent pick: Control + Option + B), the page the popover opens on (agent pick: the page you left), and start at login (agent pick: yes). The choices are at the end of "Desktop and menu bar" in [no-domain-spec.md](design/no-domain-spec.md)                                      | W10        |
| U   | Read the new words that no mock holds, in the app after a deploy: Link an agent, the first setup, the Privacy page, the Plugins pages, a locked note in the app. Each track file names them                                                                                                                         | none       |
| B   | Deploy the Worker. `PAIRING = "1"` is on in `worker/wrangler.example.toml` (owner turned it on, 2026-12-29). Run `ops/phone.sh` first, for the `pair_claims` table. Then, on the home server, open Settings, Devices, Add a device, and link each device. Each device stops until it is linked                      | none       |

## V2

After every track above. V1: the home helper adds the bits of a journal entry about a choice to that decision's note, on the check screen ([helpers.md](intent/helpers.md) aim 2); needs U1. V4: a resource can be a PDF or another format. V5: one target sits under two goals ([goals.md](intent/goals.md)).

## Rules

- How work moves (builders, briefs, review, merge, what waits for the owner): `.claude/playbook/workflow.md`. How to read and update this map: the `roadmap` skill. Qwen presets: `fast-coder` for Small, `thinking-coder` for Medium. Split a Large step before you brief it.
- Easy setup, always: a step that adds a dependency, a config value or a job also updates `ops/setup.sh`, so a new owner gets it with no extra step.
- Keep this file and each track file under 60 lines. No story of what was done. Git keeps the history.
