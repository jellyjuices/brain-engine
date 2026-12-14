---
name: roadmap
description: Reads or updates the roadmap of the current repo (by default docs/roadmap.md and the track files in docs/roadmap/). Use when the owner asks what is next, for status, what needs his approval, to plan or brief work for builders, to add steps, or to wrap up a session, and at the end of a long session or before context runs out.
---

# Roadmap

One skill for every repo. The format, the build loop, what waits for the owner and the wrap-up live in `.claude/playbook/workflow.md` (sections 2, 3, 4 and 6). This file says how to use them.

## Repo facts come first

Before anything else, read the repo's `.claude/CLAUDE.md`, section "Roadmap", if it exists. It wins over this file. It may name:

- A different plan location (one file, or phase files).
- Phases in place of tracks, or a different track file shape.
- The decisions file, if it is not `docs/ai-decisions.json`.
- Extra commands only the owner runs, extra brief rules, or a restart after a change.

Gate commands, builders and reviewer agents come from the same `.claude/CLAUDE.md`. Never guess them.

The map (`docs/roadmap.md` by default) is enough for status. Open a track file only when you work on, brief or check that track.

## Read it

For a status update or "what is next", use the `status-update` skill.

## Add work

1. Plan small (`workflow.md` section 2): name the part that already does the job, and extend it. A new command, file or workflow needs one line on why the old one cannot do it.
2. Put the step in the earliest track it fits. Make a new track only for a new goal.
3. Size it by the builder that gets it. Local builder: the `local-qwen` skill says how to count. Split a step over its size, or one on the builder's lead-only list, now.

## Brief a builder from it

Use `workflow.md` section 3, step 2. Take the step, the track's intent and its "Done when" lines from the track file.

## Update it

Run the wrap-up of `workflow.md` section 6. For the roadmap files:

1. Track file: remove done steps. Add new open work as a step in the right track. When every "Done when" line is true, delete the track file and its row in the map. Then run the repo's health command.
2. Map: the "Open steps" and "State" cells, "Next, in order", "For the owner" and the date.
