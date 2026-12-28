# Subagent coder brief

The prompt for the Claude builder agent that the session lists for roadmap steps. The agent file holds the standing rules: read the repo rules, reuse helpers, keep what works, run the checks, report format. Give only the step facts here.

Start it with that agent as `subagent_type`. Keep the model of the agent file. Pass `model` only when the repo rules or the owner name one.

## Template

```
Step <id>, <short name>, in <absolute repo path>. Branch main, <main checkout | worktree path>.
Other agents now: <who, which files, or "none">.
Base: <short hash of local main>. In a worktree, run `git merge-base HEAD main` first; if it is not this hash, rebase onto local `main` before you edit.

Goal: <one line, the owner's words in quotes if he gave them>

Read first: <intent file>, <roadmap file>, <each code file, with the functions to read>.

Done when (your work must make these true):
- <word for word from the roadmap>

You own: <files and folders>. Do not touch: <files and folders> (<who holds them>).

Use what exists: <each helper and what it does, or "nothing found">.

Edge cases: <each case, or "none">.

Owner decisions (final, do not reopen): <list, or "none">.

Checks: <the test files to run, plus typecheck and lint, and the repo's audit of changed files, such as `npm run audit`, so a function that grew too complex fails before the merge>.

Edit files with the Edit and Write tools only. Never with Python, sed, awk or heredocs. If the Edit tool is denied for a file, stop and report it.

<Commit by path when the checks pass. | Do not commit.>
```
