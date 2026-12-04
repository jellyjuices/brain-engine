---
name: roadmap
description: Reads or updates the roadmap in docs/plan/roadmap/ in brain-engine, the one plan. Use when the owner asks what is next, for status, what needs their approval, to plan or brief work for builders, or to wrap up a session, and at the end of a long session or before context runs out.
---

# Roadmap

The plan lives in `docs/plan/roadmap/`. It lists only work still to do.

- `README.md` is the guide: the tracks table, "Next, in order", "For the owner", V2, and the rules. Read it first. It is enough for status.
- One file per track (`polish.md`, `sorting.md`, `remote.md`, `tags.md`, `screens.md`, `engine.md`). Each has an intent, a "Done when" list, limits, what is built now, and steps. Open a track file only when you work on, brief or check that track.

## Read it (status or next steps)

1. Read `docs/plan/roadmap/README.md`, then `git log --oneline -15` and `git status --short`.
2. For each track in play, open its file and check its open steps and "Done when" lines against the code. A line that is true in code is done.
3. Reply in three short groups:
   - **Done since last time**: one line each.
   - **Needs you**: the "For the owner" rows, things to look at on a small screen, commands only the owner runs (deploy, push, `rm`, restart). Lettered, so the owner can answer by letter.
   - **Next, in order**: open steps by what unblocks the most, with size and the builder named in "How to work here".
4. Flag any step that looks like it needs re-work, in one line with the reason.

## Brief a builder from it

1. Give the builder the step, the track's intent and its "Done when" lines, word for word, from the track file.
2. Name the files it owns. Two builders never own the same file.
3. When it reports back, give the reviewer agent the same "Done when" lines to check.

## Update it (end of work)

1. Finish or stop the work in hand. Do not start new work.
2. Commit what is done, by path. List anything uncommitted and why.
3. Update the track file:
   - Remove done steps. When every "Done when" line in a track is true, delete the track file and its row in the README.
   - Add new open work as a step in the right track file: task, size, what it needs.
   - A new track gets its own file with an intent and a link, "Done when" lines a reviewer can check, limits, now and steps, plus a row in the README table.
   - No past decisions, no story of the session, no "we tried".
4. Update the README: the "Open steps" and "State" cells, "Next, in order", "For the owner", and the date at the top.
5. Tidy the space: no stray mock files, no scratch files in the repo, no leftover worktrees you made.
6. Reply with what is done, what is in the roadmap, and what needs the owner.

## Rules

- Plain words, one idea per sentence, owner words only, Canadian English, no em dashes.
- Each "Done when" line is one check that is true or false. Not "looks good".
- Link to the intent or spec doc instead of copying it.
- Keep each track file under 60 lines. If a step needs more than two lines, the detail belongs in a spec under `docs/design/`.
