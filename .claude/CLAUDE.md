# Claude Code

The rules for this repo are in AGENTS.md, imported below. This file adds Claude Code workflow only.

@../AGENTS.md

## Gates

Two gate scripts. Each runs every step, then fails at the end if any failed.

- `npm run gates` (lean): typecheck, lint, format, size, `npm run audit` (fallow on the files changed since `main`) and every test.
- `npm run gates:full`: the lean gates, plus `npm run health` (fallow on the whole repo against `ops/fallow/`), the privacy scan and the build. About 100 seconds of CPU.

- **Each step commits on its own branch** (`jelly/<id>` for a Qwen run). A later step can use that branch as its base.
- **Every commit on a step branch runs `npm run gates`** (lean, no fallow health). Fix or send back every failure, the audit included.
- **Merge into `main` when a track's batch of steps is done**, not after each step. Each merge runs `npm run gates:full` once, right before the merge commit. A fix for a broken `main` merges at once.
- Only a large visual UI change waits for the owner's yes. Everything else merges without it.
- Builder agents never run either script.
- A new health finding is fixed, never hidden. Run `npm run health:save` only after a cleanup lowers the count.
- A builder runs only what its change touches: the test files it added or changed (`npm run test:app -- test/<file>`, or `node --test engine/test/<file>.test.ts`), plus `npm run typecheck` and `npm run lint`.
- Never run a test suite twice to check for a flake. Name the test and add it to the roadmap.

## Builds and reviews

- Keep 3 to 4 Qwen runs in the queue. Start each with `jelly task <preset> <brief> --json`, in the background. Do not poll. When a run ends, review it, commit it on its branch, and queue the next one.
- The queue is shared with other repos. Never run `jelly unload` while a run is in the queue.
- Briefs live in `~/.jelly/briefs/brain-engine/`, never in this repo.
- A run passes when its checks pass. jelly ignores `scope` and `max_diff_lines`, so the brief's checks must catch every miss.
- Each brief names the format and gate commands to run before the agent stops, adds a check that old behaviour still works, and names the function to reuse. Quote checks that hold `: ` or start with `!`.
- The lead reads each diff itself. The `web-reviewer` and `engine-reviewer` agents are for a large change or when the owner asks.

## Skills and agents by request

| Request                                             | Use                                                    |
| --------------------------------------------------- | ------------------------------------------------------ |
| Propose a flow, mock it up                          | `design-mock` skill                                    |
| Build a screen, implement mocks, fix a UI complaint | `build-ui` skill; hand off to the `ui-builder` agent   |
| Something is broken                                 | `fix-bug` skill                                        |
| Write or fix tests                                  | `write-tests` skill                                    |
| Clean up, dead code, tokens, docs, branches         | `tidy` skill; docs check with the `docs-auditor` agent |
| What's next, status, plan or wrap up the work       | `roadmap` skill                                        |
| Search or read across many files                    | `Explore` agent, or pass `model: "sonnet"`             |

## Reading code: small outputs only

Reason: big tool output stays in the chat and is read again on every call.

- fallow is the code map. For who imports a file or export, use the `fallow` MCP tools: `trace_file`, `trace_export`, `symbol_impact` before you edit anything exported. Run `audit` on changed files before you finish.
- Read one file at a time. Use `offset` and `limit` for files over 200 lines.
- Every `grep` names a path and ends in `| head -30`.
- Pipe long output (`npm test`, `vitest`, `lint`, `git diff`) through `| tail -20`.
