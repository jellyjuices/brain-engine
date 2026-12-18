---
name: local-qwen
description: Use when the user asks to run Qwen locally, use a local model, send work to jelly, or gives a clear coding task that needs exact checks.
---

# Local Qwen

Qwen builds. Claude writes the brief, starts the run, reviews and lands. Claude does not write the feature code. Slow is fine. Use a Claude model to build only if Qwen tried and failed and the user said to use Claude. One try per task. Never rerun without the user's word.

## Write the briefs

1. Size each step by `~/Git/jelly-agent/docs/design/presets.md`. It says which preset does which job and how to count a step's size. Split anything bigger than Medium into smaller Qwen steps.
2. Write every brief of the phase in one turn. Use [references/brief.md](references/brief.md) for a step and [references/fix-brief.md](references/fix-brief.md) for review fixes.
3. Save each brief outside the target repo, at an absolute path. The repo's quick gate (for builders) is in its `.claude/CLAUDE.md`.
4. Every brief sets `base: staging` and `into: staging`. A step that needs another step also sets `needs: [<id>]`. Set `needs` only when the step reads or changes code that the other step adds. Never chain steps only to set their order: one failed step ends every step after it unrun (2026-12-13: 2 failed steps ended 8 more). Name only a step that is in the queue now. A need on a step that Claude built or that joined before the ticket was made is never met, and the whole chain after it ends unrun (2026-12-10: N2 was built by Claude, so N3 to N7b never ran). Bring that step into `staging` and leave it out of `needs`. The queue holds it until the steps it needs are joined. Send the whole phase at once: do not wait for a batch to land before you send the next steps.
5. Run `jelly brief check <brief>` on each brief before its run. Fix each brief that it refuses.
6. Before you queue, bring the repo's `main` into `staging` when `main` has a gate or test fix that staging lacks. A task runs the gate of its base, so a flaky test on staging fails every task.

## Start

1. Start each brief with `(nohup jelly task <preset> <brief_path> --json > /dev/null 2>&1 &)`.
2. Keep the subshell. Never use `run_in_background`: each finished run would wake the chat. Never call `wait`: it keeps the Bash call open until every run ends.
3. Never start colibri, `coli serve` or `mini` directly. The queue lock in jelly handles the wait.
4. Run `jelly --json` once. Check that each step is in the queue. It also shows the `needs` of each ticket that waits.
5. Tell the user, then end the chat. Do not poll.

jelly does the rest with no chat. It joins each passed task into `staging`, runs the checks again, and removes the task's worktree and branch. It stops the queue and tells the owner for the stop list.

## Plan the night

- One job and one exact check per brief.
- Queue every step that is ready. The night does only what is in the queue.
- Small tasks run by day. Medium and Large tasks wait until night or until the Mac sits idle.
- 2 broken tasks in a row stop the tasks that wait.

## Review and land

Run `jelly land --json` once in the next chat. It gives the whole batch: `joined`, `failed` with the reason, `owner` (what needs a person) and `queue`. Do not read `~/.jelly/` by hand.

- `joined`: read the diff on the staging branch against the step's "Done when" lines: `git -C <repo> diff <base>...<staging branch> --stat`, then the files that matter. Run one real test.
- A fix of a few lines: make it yourself on the staging branch. A larger fix: a short fix brief to Qwen with `base:` set to the staging branch.
- `failed`: report it plainly. A Claude builder on Opus builds it by day, or a larger thinking Qwen preset runs it overnight. Do not ask the owner which (owner, 2026-12-17).
- `failed` on the gate only, with every check of its own passed: the `why` line is not the cause. Merge the branch onto the staging branch in a scratch worktree and run the lean gate once. On a pass, review it and land it like a joined result. On a fail, the gate log names the fault for the fix brief (2026-12-13: `y4d` and `i7b2` failed on a flaky test of the base, not on their code).
- `owner`: tell the user what it needs.
- When the batch is reviewed, merge the staging branch into `main` by `.claude/playbook/workflow.md`. The owner pushes `main`.
- When every result is handled, run `jelly land --mark`. The mark covers all repos, so leave it while another repo has open results.

Never kill a process jelly did not start.
