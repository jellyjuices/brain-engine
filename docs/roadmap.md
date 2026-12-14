# Roadmap

Updated 2026-12-14. The map of what is left to build. Each track has one file in [roadmap/](roadmap/) with its "Done when" checks and its steps. Open a track file only when you work on that track. The intent for every part is in [intent/](intent/README.md). When the roadmap and the intent disagree, the intent wins.

## Tracks

| Track                                        | Goal                                                                                                                            | Open steps                | State                                                                                                 |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------- | ----------------------------------------------------------------------------------------------------- |
| [P: Polish](roadmap/polish.md)               | The owner trusts the app on a low-energy day                                                                                    | P5, P22, P23              | P5 and P22 wait on D and E. P23 ready                                                                 |
| [S: Sorting](roadmap/sorting.md)             | Sorting happens for the owner, who can see and fix it                                                                           | S5                        | Waits on F                                                                                            |
| [T: Tags](roadmap/tags.md)                   | Light labels across the brain                                                                                                   | T4                        | Waits on C                                                                                            |
| [E: Engine upkeep](roadmap/engine.md)        | No dead code, no skipped or flaky tests                                                                                         | E11, E16, E19, E20        | E20 first: it fails the gate. E11 waits on U6. E16 on I                                               |
| [I: Resources](roadmap/resources.md)         | A file or a pasted text becomes a resource, split like a journal into to-dos and notes, checked in Inbox                        | I7b, I8                   | I7b is on `jelly/staging`. `i7b4-fix-test-waits` to send                                              |
| [Q: Ask the brain](roadmap/query.md)         | Find by words or a question; see how a subject changed and where the records differ from what the owner thinks                  | Q4, Q6, Q7, Q9, Q10b, Q12 | Mocks final. `q6a` on `jelly/staging`. `q9a` failed its own test. Fix 8 briefs to the spec, then send |
| [X: Outside sources](roadmap/outside.md)     | A link in a line is a reference: the helper pulls it into a stack, then sorts it into to-dos and notes to check                 | X12                       | Waits on P                                                                                            |
| [U: Screens](roadmap/screens.md)             | Each tab does what its intent says                                                                                              | U1 to U3, U5 to U7        | U2 needs a mock. The rest after I, Q and X                                                            |
| [R: Remote work](roadmap/remote.md)          | Intake and long jobs from any device, no Claude                                                                                 | R1, R3c, R4, R5, R6       | Waits on A and G                                                                                      |
| [N: Intake tracks](roadmap/intake-tracks.md) | The first intake starts with work or with the owner, then hands off to the other                                                | N4, N6 to N8, N10, N11    | `n10c` on `jelly/staging`. `n4-fix`, `n10c-fix-tests`, `n10d-fix` to send. N6b and N8 need mocks      |
| [L: Looks](roadmap/looks.md)                 | Each brain can look like its owner's own, with no redesign: a one-time desktop setup helper picks the look, Settings changes it | L6 to L10b                | L6 and L10a wait on J                                                                                 |
| [M: MCP door](roadmap/door.md)               | The owner's own AI app reaches the brain from anywhere, and only the owner gets in                                              | M4, M5                    | M4 waits on K                                                                                         |
| [W: No domain](roadmap/no-domain.md)         | A new owner reaches the brain with one Cloudflare account and pairs each device with a QR, desktop and menu bar too             | W1 to W12                 | W1 waits on H. W2, W3, W7 ready. W5, W8, W11, W12 need mocks                                          |
| [UP: Updates](roadmap/update.md)             | A new version reaches every owner with one tap in Settings, and the daily check costs almost nothing                            | UP1 to UP6                | UP1 to UP3 ready. UP5 needs a mock                                                                    |
| [VA: Voice audio](roadmap/voice-audio.md)    | A spoken journal entry keeps its recording, and the entry page plays it first                                                   | VA1 to VA6                | VA1 to VA5 queued on Qwen 2026-12-14. VA6 after they land                                             |
| [Y: Plugins](roadmap/plugins.md)             | One plugin interface anyone can build on. The calendar and Hex come first, each with a switch and setup in Settings             | Y3 to Y6                  | Y4 is on `jelly/staging`. `y4e1` to `y4e4` to send. Y3 needs a mock. Y6 after Y4e                     |

## Next, in order

1. E20 with `fix-bug`: the note edit test that fails the gate. Then merge `jelly/staging` into `main` when the owner says yes: it holds `i7b1`, `i7b2`, `i7b4`, `n10c`, `q6a`, `y4d` and the fix for note sections that draw over each other.
2. Send to Qwen, once the old Voice audio runs are out of the queue: the fix briefs `i7b4-fix-test-waits`, `n10c-fix-tests`, `q6a-fix-tests`, `n10d-fix`, `n4-fix` (all in `~/.jelly/briefs/brain-engine/`, checked), then `y4e1` to `y4e4`, `n6a`, `n7a`, `n7c`, `n7b` and P23. `q9a` failed its own test: write a new, smaller brief. Then rewrite the briefs for `q4b`, `q6b`, `q6c`, `q7`, `q9b`, `q10b`, `q12a`, `q12b` to match [ask-spec.md](design/ask-spec.md) (the owner's last Ask feedback is in the mocks; no owner wait) and send them. Delete the Ask and Resource mock files when their builds land (Q12b and I7b4). A Claude builder runs on Opus.
3. Voice audio ([VA](roadmap/voice-audio.md)): land `va1`, `va2`, `va3a`, `va3b`, `va4a`, `va4b1`, `va4b2`, `va5` from `jelly/staging`, then VA6 (delete the mocks). A Claude builder runs on Opus.
4. The Y3, U2, N6b and N8 mocks with `design-mock`. H (Workers VPC check) unblocks W1; W2 and W3 go to Qwen in the next queue.
5. After that: E16 (never-subject words) on Qwen. E19 (settings out of `me/`) after N7b. X12 (OAuth 2 sign-in) after the Y3 mock, then P. Then U1, U3 and U5. U7 whenever the owner opens it with an agent. R1 after G. R4 after A. Y5 after the Y3 mock and Y4. U6, goals rethought, last. Then V2.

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
| H   | Say go for a test Worker and a Workers VPC service on your Cloudflare account. Nothing live changes                                                                                                   | W1         |
| O   | After W4: run the new setup and deploy, check the app and voice from outside, then delete the home server's public DNS name                                                                           | W done     |

## V2

After every track above. V1: the home helper adds the bits of a journal entry about a choice to that decision's note, on the check screen ([helpers.md](intent/helpers.md) aim 2); needs U1. V4: a resource can be a PDF or another format.

## Rules

- How work moves (builders, briefs, review, merge, what waits for the owner): `.claude/playbook/workflow.md`. How to read and update this map: the `roadmap` skill. Qwen presets: `fast-coder` for Small, `thinking-coder` for Medium. Split a Large step before you brief it.
- Easy setup, always: a step that adds a dependency, a config value or a job also updates `ops/setup.sh`, so a new owner gets it with no extra step.
- Keep this file and each track file under 60 lines. No story of what was done. Git keeps the history.
