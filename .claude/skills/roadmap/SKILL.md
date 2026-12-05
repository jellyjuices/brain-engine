---
name: roadmap
description: Reads or updates the roadmap in brain-engine (docs/roadmap.md and the track files in docs/roadmap/). Use when the owner asks what is next, for status, what needs their approval, to plan or brief work for builders, or to wrap up a session, and at the end of a long session or before context runs out.
---

# Roadmap

- `docs/roadmap.md` is the map: the tracks table, "Next, in order", "For the owner", V2 and the rules. Read it first. It is enough for status.
- `docs/roadmap/<track>.md` holds one track: intent, "Done when", limits, now and steps. Open it only when you work on, brief or check that track.

## Track file format

- **Intent**: why the track exists, with a link to its intent doc.
- **Done when**: plain checks. Each line is true or false, and a reviewer agent can check it against the code or the app. No line like "feels good".
- **Limits**: what must stay true while the work goes on.
- **Now**: what is built today. At most 3 lines: only what a builder needs and cannot read in the code.
- **Steps**: a table of open tasks: #, step, size (Small, Medium, Large), what it needs.

## Read it (status or next steps)

1. Read `docs/roadmap.md`, then `git log --oneline -15` and `git status --short`.
2. For each track in play, open its file and check its open steps and "Done when" lines against the code. A line that is true in code is done.
3. Reply in three short groups:
   - **Done since last time**: one line each.
   - **Needs you**: the "For the owner" rows, things to look at on a small screen, commands only the owner runs (deploy, push, `rm`), and every `high` entry in `docs/ai-decisions.json` with `told_owner: false` (then set it to `true`). Lettered, so the owner can answer by letter.
   - **Next, in order**: open steps by what unblocks the most, with size and the builder named in the rules.
4. Flag any step that looks like it needs re-work, in one line with the reason.

## Brief a builder from it

1. Give the builder the step, the track's intent and its "Done when" lines, word for word, from the track file.
2. Name the files it owns. Two builders never own the same file.
3. When it reports back, read the diff yourself against the same "Done when" lines. Commit it on its branch after `npm run gates`. Merge into `main` with `npm run gates:full` when the track's batch is done.

## Update it (end of work)

1. Finish or stop the work in hand. Do not start new work.
2. Commit what is done, by path. List anything uncommitted and why.
3. Update the track file:
   - Remove done steps. When every "Done when" line is true, delete the track file and its row in `docs/roadmap.md`.
   - Add new open work as a step in the right track file.
   - A new track gets its own file in the format above, plus a row in the map.
   - No past decisions, no story of the session, no "we tried".
4. Update `docs/roadmap.md`: the "Open steps" and "State" cells, "Next, in order", "For the owner", and the date.
5. Tidy the space: no stray mock files, no scratch files in the repo, no leftover worktrees you made.
6. Reply with what is done, what is in the roadmap, and what needs the owner.

## Rules

- Plain words, one idea per sentence, owner words only, Canadian English, no em dashes.
- Link to the intent or spec doc instead of copying it.
- Keep the map and each track file under 60 lines. If a step needs more than two lines, the detail belongs in a spec under `docs/design/`.
- After a server change, restart it: `launchctl kickstart -k gui/$(id -u)/com.brain.serve`.
- Only a large visual UI change (a new screen, a new flow, a redesign) waits for the owner, as a mock. Every other step lands without the owner's yes. "Needs" says "owner yes" only for that, or for a choice only the owner can make (scope, stack, a data format).
- A fix for a bug the owner flagged lands, and the owner gets one line: "check <what> after the deploy". Mark it done at once. A visual check is never a blocker.
