# Workflow

How work moves in every repo: from an idea to a merged, checked change. The `project-start` skill starts and plans by it. The `project-cycle` skill lands, sends and reports by it. A repo states only its own names (gate commands, builder, reviewer agents) in its `.claude/CLAUDE.md`.

## Roles

- **the owner, the owner.** Sets direction, decides scope, stack and data formats, approves each new screen and feature as a mock, deploys, pushes `main`.
- **Claude, the lead.** Plans, writes briefs, reviews every diff, commits, merges, keeps the docs true. Keeps its own context small.
- **Builders.** Write the code for one step. Pick the builder with the first match. Do not ask. Say the pick in one line.
  1. the owner's words in this chat ("on Sonnet", "on Qwen", "local"). They hold for this cycle only.
  2. The repo rules name a builder.
  3. The repo uses jelly: the local builder through `jelly task` (the `local-qwen` skill).
  4. Else: Claude builder agents on Sonnet.

  In a local repo, a Claude builder builds only when the local builder failed on the step and the owner says so.

- **Reviewers.** Read-only agents. The repo's part reviewer, else `step-reviewer`. For a small diff, the lead reviews alone.

## 1. Intent

- `docs/intent/README.md` plus one file per area. Each file under 60 lines.
- Aims are checkable. Open questions are written in the doc. Ask the owner only those that block the work.
- When a step shows the intent is wrong, stop. Fix the intent doc. Ask the owner if the scope changes.

## 2. Roadmap

- `docs/roadmap.md` is the map. One file per track in `docs/roadmap/`. Both under 60 lines.
- The map: tracks table (track, goal, open steps, state), "Next, in order", "For the owner" (lettered), "Later", rules. The date at the top.
- A track file: **Intent** (link), **Done when** (true or false lines), **Limits**, **Now** (at most 3 lines), **Steps** table (#, step, size, needs).
- Each step row starts with a short name in bold, 2 to 5 plain words.
- Each step is one commit one builder can finish alone. Size: Small, Medium or Large, counted in files and lines by the limits of the builder that gets it. The local builder's limits: the `local-qwen` skill. A Claude builder's limit: 40 changed files in one step. Split a step that is over the limits of its builder. Never give a step to a larger model because it is too large.
- Every wait on the owner is one lettered row in "For the owner". A step's "Needs" cell names the letter, such as "owner task C". A step never holds its own question.
- **Record the owner's answer in the same turn.** Any agent, in any thread or chat, that gets the owner's answer to a lettered row, a mock round or a choice writes it to the repo before it ends its turn: remove or change the row, change the step's "Needs" cell and the track's "Now", add "(owner said <answer>, <date>)", and update the spec when a mock changed. Commit it. An answer that lives only in a chat is lost.
- **A mock round with feedback is not an open wait.** When the owner gives feedback and the agent applies all of it, the spec and steps follow the new mocks. Do not hold the builds for another yes. Hold only when the owner says "show me again".
- Track 0 is the walking skeleton: one real input to one real output, gates pass.
- **Plan small.** Before you add a track, step, command, file or workflow, find the part that already does the job and extend it. A new part needs one line on why the old part cannot do it.
- A detail longer than two lines goes in a spec in `docs/design/`, not in the track file. Link the intent or spec. Do not copy it.
- Remove a step when it lands. Delete a track file and its row when every "Done when" line is true.
- No history, no story of the session, no "we tried", no "moved from". Git keeps it.
- A repo that runs tracks strictly one after another may call them phases. The format stays the same.

## 3. Build loop

1. **Pick** the open steps that unblock the most work. Steps that share files run one after the other.
2. **Brief** each builder from its template: the `local-qwen` skill for the local builder, `.claude/skills/project-cycle/references/briefs/` for Claude agents. Give the "Done when" lines word for word. Name the files it owns and the files it must not touch. Name the helper to reuse and the spec or mock the step builds. Add the brief rules that the repo's "Roadmap" section names.
3. **Start** the runs in the background. Local: queue the whole batch and end the chat (the `local-qwen` skill). Claude: the `orchestrate-subagents` skill sets the count, the model and the place. Do not poll. Review happens in a new chat.
4. **Review** the diff yourself against the "Done when" lines. Passing gates are not enough. Start a reviewer agent for a large change or when the owner asks.
5. **Fix.** A fix of a few lines with a clear cause: do it yourself. A larger fix: a short fix brief back to the same builder, in its checkout and branch.
6. **Test for real** when the step touches processes, files or servers.
7. **Commit** each step after the quick gate passes. The lead runs the lean gate once on `staging` after the last step of a batch joins it. Every builder commits on its own branch in a worktree: the local builder on `jelly/<id>`, a Claude builder on its own branch. Each passed step joins into `staging` (see "Staging branch" below). No builder commits on `main`.
8. **Merge** `staging` into `main` when a track's batch is done. Only the `project-cycle` lead does this merge. Run the full gate once, right before the merge commit. Bump the version once per merge. A fix for a broken `main` merges at once. A repo rule that asks for the owner's yes wins: list the merge under "Open questions".
9. **Update the roadmap.** Then run the health gate.

**Staging branch.** Every repo uses one branch named `staging`. Work moves in 4 stages:

1. Each step runs on its own branch in a worktree: `jelly/<id>` for a local task, its own branch for a Claude subagent.
2. A step that passes its checks joins into `staging`. jelly joins local tasks and runs their checks again there. The lead merges each passed subagent branch into `staging`.
3. The `project-cycle` lead reviews the batch on `staging`, runs the full gate and merges it into `main` with `git merge --no-ff`.
4. The owner pushes `main` when they want to. Never tell the owner to push, never list it as a next step, never give the push command.

Every brief sets `base: staging` and `into: staging`. `staging` has its own worktree at `<repo>-worktrees/staging`. Never check it out in the main checkout. Unreviewed work never reaches `main`, and a break stays on `staging`.

**When a run fails.** Report it in one line. Split the step, or write a finish brief, and start it. Never rerun the same brief unchanged.

**Turn each fail into a check.** When a run or a review finds a break, add a check that catches it next time: a line in the brief template, a gate, a test or a lint rule. When the break shows what a builder cannot do, change the builder's limits at their source.

**Health gate between tracks.** Run the repo's health command. Each new finding becomes a Small step at the top of the next track. Save a new baseline only after a cleanup lowers the count. Never save one to hide a finding.

## 4. What waits for the owner

Only these:

- A new screen, a new feature a user sees, or a redesign. the owner approves it as a mock first ([mocks.md](mocks.md)).
- A choice only the owner can make: scope, stack, a data format, cost, a download, a global setting.
- Deploy.

Everything else lands without his yes. A fix for a bug the owner flagged lands at once, and he gets one line: "check <what> after the deploy". A visual check after a build never blocks a step.

## 5. Checkpoints

After each track, or sooner when something needs his eyes:

- What landed, in 2 or 3 lines, with commit hashes.
- Exact test steps, one action per line.
- At most 2 questions, each with 2 options and your pick.
- Put his feedback in the roadmap as steps. Put a change of what the project is in the intent.
- Build the next track while he tests.

## 6. Status and wrap-up

- **Status**: the `status-update` skill.
- **Wrap-up** (session end or context almost full):
  1. Finish or stop the work in hand. Start nothing new.
  2. Commit the done work by path. List what is not committed and why.
  3. Update the roadmap and the date: the track files, then the map cells, "Next, in order" and "For the owner".
  4. Log major decisions in the decisions file.
  5. Remove scratch files, and the worktrees and branches you made once they are merged.
  6. Tell the owner what is done, what is next, what waits for him, and each `high` decision with `told_owner: false`. Then set it to `true`.

## 7. Context and cost

- **One job in each chat.** Every turn reads the whole chat again, so a long chat costs more on each turn. Start a new chat after you queue a batch, after a build lands, and after two failed fixes of the same problem.
- **One lead in a checkout at a time.** A second chat in the same repo works in its own worktree and branch. In a shared checkout, never run `git commit --amend`, and delete each probe or scratch file you made before you end.
- **Brief writers and wide readers run on Sonnet.** Give each one a list of paths to read.
- Subagents and local runs read wide. The lead keeps their conclusions only.
- Agent count and model: the `orchestrate-subagents` skill.
- Every grep names a path and ends in `| head -30`. Long output goes through `| tail -20`.
- No screenshots to check routine code. Use typecheck, lint and tests.
- Never run a test suite twice to check for a flake. Name the test and add a step.
