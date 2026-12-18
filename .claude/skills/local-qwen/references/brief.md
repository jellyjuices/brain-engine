# Step brief

The brief for `jelly task <preset> <brief>`. Save it as `~/.jelly/briefs/<repo>/<id>.md`, never in the repo. The repo's quick gate (for builders) is in its `.claude/CLAUDE.md`. Field rules: `~/Git/jelly-agent/docs/design/brief.md`. Size, preset and limits: `~/Git/jelly-agent/docs/design/presets.md`.

## How to fill it

- Size the step first, by `presets.md`. A step over the limits of its size fails: split it before the run.
- Copy the "Done when" lines from the roadmap word for word. Add exact function names, types and formats.
- Put each "Done when" line that a command can test in `checks` too.
- Add one keep check per function, export, command or message that the step must not break, such as `"grep -q 'export function addJournalNote' src/journal.ts"`, or the old test file. Qwen deletes code that it does not understand.
- Name each helper that already does part of the work. Find helpers with fallow `find_similar_code` or a grep of the shared folders.
- When the step is a variant of an old path, keep the "Route it through" line. Qwen copies whole functions.
- Paste one short test from the repo as the example. Qwen breaks test rules that it cannot see.
- Write each edge case in words, such as "untracked files count as changes". Qwen does only what the brief says.
- Put quotes around each check that contains `: ` or starts with `!`.
- Run each grep check on the base before you send the brief. Name every file it matches in the brief, so the step's files and its check agree.
- Delete each section that has nothing true to say.
- A file over 300 lines, such as a mock: tell the agent to write a short first version, then add to it in parts of at most 120 lines. One tool call that holds the whole file stops the run with a format error.
- The agent reads with `jread` and edits with `jedit`, and jelly tells it how. Never tell it to use `sed`, `tail` on a check, or `git checkout`.

## Template

````markdown
---
id: <step-id>-<short-name>
repo: <absolute repo path>
base: <main, or the staging branch when the step needs another step>
needs: [<ids of the steps that must be joined first; leave the line out when there are none>]
size: <small|medium>
time_limit: <minutes for this size and speed, from limits.task>
steps: <steps for this size and speed, from limits.task>
checks:
  - <quick gate command, such as npm run gates:quick>
  - <the test file this step adds: node --test path/to/new.test.ts>
  - "<a keep check for each function, export or command the step must not break>"
  - "<a grep check for a Done when line, quoted>"
---

Step <id> in the <repo> repo: <one sentence: what is true when the step is done>.

## Read first

`AGENTS.md`, <each file, with the functions to read in brackets>.

## Done when (all must be true)

- <Done when line, word for word, with exact names>
- Change only what these lines name. Keep every other function, message and exit code as it is.

## Use what exists

- Route it through `<function>` in `<file>`. Do not copy its body.
- <helper>: <what it does>. Call it. Do not write a second one.

## Edge cases

- <each case the code and the tests must cover>

## Test example

Copy the style of this test. Reuse `<fake or fixture>` from `<file>`.

```ts
<one short test from the repo>
```

## Rules

<the house rules that apply to these files, one short sentence each>. Change only these files: <list>. Create no other file.

Before you stop, run `<format command>` on the files you changed, then `<quick gate command>`.
````
