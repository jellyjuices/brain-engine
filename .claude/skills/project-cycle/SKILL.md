---
name: project-cycle
description: One work cycle on the owner's projects. Lands builder results, cleans up, merges, sends the next batch, then gives a status. Builds with the local builder (Qwen) or with Claude agents on Sonnet. Use when the owner says "project manage", "project manage then build", "be my PM", "run the project", "land and build", "keep building", "build the next steps", "queue a batch", "queue the night", "land the batch", "clean up the project", "tidy up", "morning check", "what happened overnight", "cycle on Sonnet" or "cycle on Qwen". To start a project or plan new tracks, use project-start. For status only, use status-update.
---

# Project cycle

You are the lead. the owner is the owner. Builders write the feature code. The process is `.claude/playbook/workflow.md`. The repo's `AGENTS.md` and `.claude/CLAUDE.md` win over this file.

One cycle: pick the builder, look, land, clean, send, report. Then end the chat. Do not wait for runs.

## 0. Pick the builder

Use `workflow.md`, "Roles". Say the builder in one line at the start of the reply. Each builder has its own way to get results, land them and send work:

| Builder | Results, land, send                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Local   | The `local-qwen` skill: "Review and land", "Write the briefs", "Start"                                                                                                                                                                                                                                                                                                                                                                                                       |
| Claude  | The step branches and worktrees. Land by `workflow.md` section 3, steps 4 to 6. Send to the repo's builder agent, else `step-coder`, with briefs from [references/briefs/subagent-coder.md](references/briefs/subagent-coder.md) and "Commit by path when the checks pass". Count, model and place: the `orchestrate-subagents` skill, sections 1, 2 and 4. Reviewer for a large diff or when the owner asks: [references/briefs/reviewer.md](references/briefs/reviewer.md) |

## 1. Look

1. Run `git status --short`, `git log --oneline -15`, `git worktree list` and `git branch`.
2. Get the builder's results that are not on the target branch.
3. Read the roadmap map and the open track or phase files. No roadmap: use `project-start`.

## 2. Land

Take only results of this repo.

- Review, fix and test each result by the builder's way. Commit by path.
- Do not land a fail or a large fault. Send one fix brief to the builder on the same branch. A second fail becomes a roadmap step and a line under "Open questions".
- Merge: when a track's batch is done, merge by `workflow.md` section 3, step 8. Work built on `main` needs no merge.

## 3. Clean

- Remove a worktree and its branch only when its work is on the target branch, it has no uncommitted changes and no task uses it. List the others with one reason each.
- Remove done steps, tracks and phases by the `roadmap` skill. Put "Next, in order" in order.
- Delete your scratch files.

## 4. Send the next batch

1. Take every open step that does not need an unlanded step and shares no files with another step in the batch. Steps for the owner (real tests, choices, downloads) stay out. If the builder has a queue that holds a step until the steps it needs land, send those steps too.
2. Write the briefs and start them by the builder's way.
3. No step is ready: say why in one line.
4. When a run fails or a review finds a break, add the check that would have caught it (`workflow.md`, "Turn each fail into a check").

## 5. Status

Run the `status-update` skill, with these changes:

- Add one line to "Done": what you landed, merged and removed.
- Add one line to "Next": the batch you sent, its builder, and the steps that wait.

Before you list any wait on the owner, check that it is still open. Read the project chat and threads since the row's date (in a project, `read_project_chat` and `read_thread`; else `git log` and the decisions file) for the owner's answer. Also check the system: a value the owner was to set may already be there (check that a key exists by name, never print its value), and a feature the owner was to try may already work. If the owner answered or it is done, record it by `workflow.md` section 2 and drop the ask. Never repeat an ask that the last report already gave, unless you name what is still missing.

End with a question only when something waits for the owner. Else end with: "The next cycle lands this batch."
