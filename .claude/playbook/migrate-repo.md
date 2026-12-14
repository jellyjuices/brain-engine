# Migrate a repo to the standard

For a repo that predates the playbook. Do it in small commits, one area each, while no other agent writes. Keep every rule that is still true. Delete the rest.

## Steps

1. **Read.** `AGENTS.md`, every `CLAUDE.md`, `.claude/`, `docs/`, `package.json` scripts, `git log --oneline -30`.
2. **Sort each rule** into one of three piles:
   - Already in `~/.claude/CLAUDE.md` or the playbook: delete it from the repo.
   - A repo fact or a repo exception: keep it, in the home `repo-standard.md` names.
   - Stale (an old tool, a dropped script): delete it.
3. **Intent.** Write `docs/intent/` in adopt mode (`project-start` skill, interview reference). Read the code first. Ask the owner only what the code cannot tell.
4. **Roadmap.** Move open plans from loose files (`tasks/`, `*_PLAN.md`) into tracks. Delete the old files.
5. **Gates.** Add the lean and full gate scripts, `size`, `health`, `health:save`. Save the fallow baseline.
6. **Agent files.** Split `AGENTS.md` and `.claude/CLAUDE.md` by the table in `repo-standard.md`. Add reviewer agents. Delete any repo copy of the `roadmap` skill, and move its repo-only lines to the "Roadmap" section of `.claude/CLAUDE.md`.
7. **Settings.** Check the deny list and the deploy guard. Remove hooks for tools no longer used.
8. **Decisions log.** Start `docs/ai-decisions.json`. Log the migration as one `high` entry.
9. Run the full gate. Tell the owner what moved and what was deleted.

## jelly-agent: known gaps

| Gap                                                | Fix                                                                          |
| -------------------------------------------------- | ---------------------------------------------------------------------------- |
| Gate names `gates:short` (lean) and `gates` (full) | Keep for now; stated in its `.claude/CLAUDE.md`                              |
| `docs/decisions.json` name                         | Keep; `status-update` reads both names                                       |
| Merge into `main` waits for the owner's yes        | Repo exception today. Align with `workflow.md` section 4 if the owner agrees |
