# Reviewer brief

The prompt for a review after a builder ends a step. Use the repo's reviewer agent for the part, else the step reviewer agent that the session lists. The agent file holds the checklist and the report format. Give only the step facts.

```
Review step <id>, <short name>, in <absolute repo path>. Read only.
Change: <commit range | worktree path and branch>.
Built by: <the builder, and its preset or agent>.
What changed: <one line>. Intended: <planned skips and known gaps, or "none">. Ignore: <list, or "nothing">.

Done when:
- <word for word from the roadmap>

Edge cases the brief named: <list, or "none">.
Checks: <the checks from the builder brief>.
```
