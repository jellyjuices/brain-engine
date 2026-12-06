---
name: roadmap
description: Reads or updates the roadmap in brain-engine (docs/roadmap.md and the track files in docs/roadmap/). Use when the owner asks what is next, for status, what needs their approval, to plan or brief work for builders, or to wrap up a session, and at the end of a long session or before context runs out.
---

# Roadmap

- `docs/roadmap.md` is the map: the tracks table, "Next, in order", "For the owner", V2 and the rules. Read it first. It is enough for status.
- `docs/roadmap/<track>.md` holds one track. Open it only when you work on, brief or check that track.
- The track file format, the build loop, what waits for the owner and the wrap-up steps: `~/.claude/playbook/workflow.md` (parts 2, 3, 4 and 6). This file adds only what is true for this repo.

## Read it (status or next steps)

1. Read `docs/roadmap.md`, then `git log --oneline -15` and `git status --short`.
2. For each track in play, open its file and check its open steps and "Done when" lines against the code. A line that is true in code is done.
3. Reply in three short groups:
   - **Done since last time**: one line each.
   - **Needs you**: the "For the owner" rows, things to look at on a small screen, commands only the owner runs (deploy, push, `rm`), and every `high` entry in `docs/ai-decisions.json` with `told_owner: false` (then set it to `true`). Lettered, so the owner can answer by letter.
   - **Next, in order**: open steps by what unblocks the most, with size and builder.
4. Flag any step that looks like it needs re-work, in one line with the reason.

## Brief a builder from it

1. Give the builder the step, the track's intent and its "Done when" lines, word for word, from the track file.
2. Name the files it owns. Two builders never own the same file.
3. Read the diff yourself against the same "Done when" lines. Commit it on its branch after `npm run gates`. Merge into `main` with `npm run gates:full` when the track's batch is done.

## Update it (end of work)

1. Track file: remove done steps. Add new open work as a step in the right track. When every "Done when" line is true, delete the track file and its row in the map.
2. Map: the "Open steps" and "State" cells, "Next, in order", "For the owner" and the date.
3. Every wait on the owner is one lettered row in "For the owner". A step's "Needs" cell names the letter, such as "owner choice B". A step never holds its own question.
4. Remove stray mock files, scratch files and the worktrees you made.

## Rules

- Owner words only. Link to the intent or spec doc instead of copying it.
- No "moved from", "was S15", "owner said yes" or other history in a step. Git keeps it.
- If a step needs more than two lines, the detail belongs in a spec under `docs/design/`.
- After a server change, restart it: `launchctl kickstart -k gui/$(id -u)/com.brain.serve`.
- A fix for a bug the owner flagged lands, and the owner gets one line: "check <what> after the deploy". A visual check is never a blocker.
