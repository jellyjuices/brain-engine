# Repo standard

The shape every repo of the owner's has. brain-engine is the reference repo. Copy from it when in doubt.

## Layout

```
<project>/
  AGENTS.md              what and why: parts, invariants, hard rules, owner words
  README.md              for a human: what it is, how to run it
  package.json           one at the root: every dependency and script
  docs/
    intent/              README.md plus one file per area. Source of truth
    roadmap.md           the map of open work
    roadmap/             one file per track
    design/              specs that need more than two lines
    ai-decisions.json    major AI decisions, ranked
  <part>/                one folder per part: app/, engine/, cli/, worker/ ...
  scripts/               setup, build and gate scripts, hooks, fallow-baselines/
  .claude/
    CLAUDE.md            line 1 area imports @../AGENTS.md; Claude workflow only
    settings.json        allow list, deny list, hooks
    rules/<part>.md      part rules, loaded by `paths:` front matter
    agents/<part>-reviewer.md
    skills/<task>/SKILL.md
```

- The root holds folders and config. No code at the root.
- One `package.json`, one lockfile, one `node_modules`.
- Briefs, run results and scratch files live outside the repo (`~/.jelly/briefs/<repo>/`, the session scratchpad).

## Which file holds what

| File                      | Holds                                                                                                                                 | Never holds                                 |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| `AGENTS.md`               | Parts table, invariants with a reason each, hard rules, concurrency rules, owner words. Every builder reads it, the local builder too | Claude-only workflow, lists the code owns   |
| `.claude/CLAUDE.md`       | Gate names, builder and reviewer names, a "Roadmap" section when the repo differs from the default layout                             | Architecture, a skill table                 |
| `.claude/rules/<part>.md` | Rules for one part, with `paths:` so they load only there                                                                             | Values the code owns (colours, sizes, keys) |
| Skill                     | A repeat task: steps, rules, a "Before you stop" checklist                                                                            | Facts that belong in `AGENTS.md`            |
| Agent                     | A read-only reviewer or a builder with fixed tools and model                                                                          | The step facts (those go in the brief)      |

Write every file for a reader who reads it once and acts. Rule, then one short reason. Tables over prose. Link the source file instead of copying a list.

Do not repeat in a repo what `~/.claude/CLAUDE.md` or this playbook says. Exception: a rule the local builder needs goes in `AGENTS.md` too, because it never reads `~/.claude`.

## Gates

Every repo has three gate levels. Each gate script runs every step, then fails at the end if any failed.

| Level | Standard name         | Runs                                                                                  | When                                      |
| ----- | --------------------- | ------------------------------------------------------------------------------------- | ----------------------------------------- |
| Quick | `npm run gates:quick` | format, lint, typecheck, size and related tests, on the files changed since `staging` | Each step commit, by the builder          |
| Lean  | `npm run gates`       | typecheck, lint, format check, size, `audit` (fallow on changed files), tests         | Once on `staging`, after a batch joins it |
| Full  | `npm run gates:full`  | lean, plus `health`, build, and `privacy` if the repo needs it                        | Once, before each merge into `main`       |

- `.claude/CLAUDE.md` names the repo's gate commands. A repo with no `gates:quick` yet keeps the old rule below. Older repos keep their names (jelly-agent: `gates:short` and `gates`) and say so.
- `size` fails on any source file over 200 lines. Never raise the limit.
- `health` runs fallow against baselines in `scripts/fallow-baselines/`. Older repos keep `ops/` until they move. `health:save` writes them. Script text: `~/.claude/skills/project-start/references/scaffold.md`.
- The full gate contains the lean gate. Never run both on the same code. When a gate fails, fix it and run only the step that failed.
- Builders run only `gates:quick`. With no `gates:quick`, they run their test files, typecheck and lint. They never run `gates` or `gates:full`.
- A git pre-push hook runs the lean gate.

### Low CPU

the owner's machine runs hot. He prefers a slow run to a hot machine. Every repo keeps its test and gate tools to few workers at low priority.

| Tool                                 | Limit in the repo                              |
| ------------------------------------ | ---------------------------------------------- |
| Vitest                               | `maxWorkers: 2` in the config                  |
| Jest                                 | `--maxWorkers=2` in the test script            |
| Playwright                           | `workers: 1` in the config                     |
| `node --test`                        | `--test-concurrency=2`, or 1 for a small suite |
| fallow                               | `--threads 2`                                  |
| oxlint                               | `--threads=2`                                  |
| Test, lint, fallow and build scripts | start with `nice -n 10`                        |

- On this machine, `~/.npmrc` and `~/.yarnrc` set `script-shell` to `~/.config/low-cpu/script-shell.sh`. Every npm and yarn script runs on the efficiency cores, except dev servers and install scripts. Never remove this setting.
- Never raise a worker limit or remove `nice` to make a run faster. Never run two gate runs, or a gate and a watcher, at once. Never start a test watcher.
- When you adopt a repo, add these limits in the same commit as the gate scripts.

## settings.json

- **allow**: the read-only and gate commands (`npm test`, `npm run typecheck`, `npm run lint`, `npm run size`), `Edit(./**)`, `Write(./**)`.
- **deny**: every deploy command, `git push * main`, `git reset --hard`, `git clean`, `rm`, reads of `.env` and key files, edits of the deploy scripts.

## Deploy guard: three layers

1. The deploy script refuses when `CLAUDECODE` or `CLAUDE_CODE_ENTRYPOINT` is set. No override flag.
2. `permissions.deny` blocks the commands, the script edits and the key reads.
3. A hard rule in `AGENTS.md`.

Building is fine. Hand the owner the artifact path and the command to run.

## Versioning

- Bump the version with every commit that changes code. Docs and agent files only: no bump.
- Minor for a normal change (`npm version minor --no-git-tag-version`). Major only when the owner says. The third number stays 0.
- Under the merge-per-batch flow, bump once per merge into `main`.
- Stage `package.json` and the lockfile with the change.
- An app with a user changelog adds an entry only when a user would notice. Plain words. No file names.

## Decisions log

`docs/ai-decisions.json` (older repos: `docs/decisions.json`). Entry fields: `id`, `date`, `by`, `area`, `decision`, `why`, `rank`, `told_owner`, `links`.

- The ranks (`high`, `medium`, `low`) and the rule to tell the owner each `high` entry are in the file's `how` line. The template is in `project-start/references/scaffold.md`.
- No design entries. the owner checks design in mocks.
- Never delete an entry. A reversal is a new entry.

## Code map

fallow is the code map for TS and JS (see `~/.claude/CLAUDE.md`). A repo needs no `.mcp.json` entry for it. Do not use code-review-graph.

## Standard skills and agents

| Item                                                                                                                               | Where                            | Notes                                                                                               |
| ---------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- | --------------------------------------------------------------------------------------------------- |
| `<part>-reviewer` agents                                                                                                           | repo                             | Read-only. Tools: Bash, Read, Grep, Glob, fallow. Same model as `~/.claude/agents/step-reviewer.md` |
| Repeat-task skills such as `fix-bug`                                                                                               | repo, when the repo has the need | Copy brain-engine's and cut what does not apply                                                     |
| `project-start`, `project-cycle`, `roadmap`, `status-update`, `orchestrate-subagents`, `clean-coding`, `tech-review`, `local-qwen` | `~/.claude/skills`               | Never copy into a repo. Repo facts for `roadmap` go in the "Roadmap" section of `.claude/CLAUDE.md` |
| Builder and reviewer agents                                                                                                        | `~/.claude/agents`               | Used when a repo has no agent of its own                                                            |

## New repo checklist

1. Interview and intent (`project-start` skill).
2. Stack. Web app: the `clean-coding` skill. Anything else: the simplest stack that fits.
3. Folders, `AGENTS.md`, `.claude/CLAUDE.md`, `settings.json`, from brain-engine.
4. `size`, `gates`, `gates:full`, `health`, `health:save` scripts. Save the first fallow baseline.
5. One reviewer agent per part. A "Roadmap" section in `.claude/CLAUDE.md` only if the repo differs from the default roadmap layout.
6. `docs/ai-decisions.json` with no entries. `docs/roadmap.md` with track 0.
7. `git init -b main`. Version `0.1.0`. Gates pass. First commit by path.
