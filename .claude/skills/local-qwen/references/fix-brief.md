# Review-fix brief

The brief for a run that fixes review findings in a step that Qwen built. It uses the same branch, with `base:` set to that branch. A review-fix run needs no approval from the owner. A rerun of a failed step does.

## How to fill it

- Take the findings from the review. Remove the wrong ones.
- Write each fix as an exact change: the file, the function, the new code shape. Do not write "fix the bug".
- Fix a change of a few lines yourself. Send only larger fixes to Qwen.
- Put each finding that you can test with a command in `checks`.
- Keep every check of the first brief, so the fix cannot break the step.
- A finding that shows a new kind of break gets a keep check here and a line in [brief.md](brief.md).

## Template

```markdown
---
id: <step-id>-fix
repo: <absolute repo path>
base: jelly/<step-id>
size: small
checks:
  - <every check from the first brief>
  - <a check for each fix that a command can test>
---

Step <id> review fixes, in the <repo> repo. Your step <id> work is on this branch. A review found the bugs below. Fix only these. Keep everything else.

## The fixes

1. <file>, `<function>`: <what is wrong, in one sentence>. <the exact change>.
2. <...>

## Tests to add or change

- `<test file>`: <the test, in one sentence>.

## Rules

<the same house rules as the first brief>.

Before you stop, run `<format command>` on the files you changed, then `<quick gate command>`.
```
