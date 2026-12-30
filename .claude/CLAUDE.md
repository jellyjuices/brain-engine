# Claude Code

The rules for this repo are in AGENTS.md, imported below. This file adds Claude Code workflow only.

@../AGENTS.md

## Gates

Three gate scripts. Each runs every step, then fails at the end if any failed.

- `npm run gates:quick` (agents): only the files changed since `staging` (or since a branch you name: `npm run gates:quick -- main`). Format and lint on those files, typecheck of the parts they touch, size, the app tests related to them (at most `APP_TEST_FILE_LIMIT` = 40 files, the closest first; the step name then says `40 closest of N`, and the lean gate on `staging` runs the rest) and the changed engine or worker test files (plus the test that matches a changed engine or worker file by name). Each step prints `PASS <step>` or `FAIL <step>` with at most 10 detail lines, and the last line is `ALL GATES PASS` or `<n> GATE(S) FAIL`. Each step has a 90 second limit (`STEP_TIMEOUT_SECONDS` in `ops/scripts/quick-gate-plan.ts`). After a `TIMEOUT` line, run only the command it names, never the whole gate again. This gate runs 2 steps at once and without `nice`.
- `npm run gates` (lean): typecheck, lint, format, size, `npm run audit` (fallow on the files changed since `main`) and every test.
- `npm run gates:full`: the lean gates, plus `npm run health` (fallow on the whole repo against `ops/fallow/`), the privacy scan and the build. About 100 seconds of CPU.

When to run each, how steps commit and merge, and what waits for the owner: `.claude/playbook/workflow.md`. Who runs which gate:

- A builder or agent on its own branch runs `npm run gates:quick`, once, before it commits. Never `npm run gates` or `gates:full`. It also runs `npm run audit` once and fixes each finding it introduced, CRAP and unused exports too: the quick gate does not run the audit, and the lean gate on `staging` fails on it.
- The lead runs `npm run gates` once on `staging`, after the last branch of a batch joins it. When the batch goes into `main` now, skip it: the full gate contains it.
- The lead runs `npm run gates:full` once, right before the merge into `main`. The pre-push hook runs it again on push.
- When a gate fails, fix it and run only the step that failed. Never run a test in a loop to look for a flake.
- Run `npm run health:save` only after a cleanup lowers the count.
- Builder worktrees share `node_modules` by a symlink. Each checkout has its own Vite cache folder (`node_modules/.vite/<checkout>`). The app tests bundle no dependency ahead of time, so no test run writes a shared bundle.
- The icon folder `app/src/components/icons/phosphor/` is generated and not in git. A new worktree has none until `npm run icons`, `npm run gates:quick`, `npm run typecheck` or `npm run test:app` runs. Run `npm run icons` first when you call `tsc`, `vitest` or `fallow` directly.
- An app test or hook has 20 seconds (`LOADED_MACHINE_TIMEOUT_MS` in `app/vite.config.ts`). Reason: the gates run at low priority, and a loaded machine made 17 tests pass the old 5 second limit on 2026-12-30. Never lower it to find slow tests.

The playbook and the roadmap, project-cycle and local-qwen skills live in this repo. Qwen runs through jelly on the home server only; a cloud session starts a Remote Control session for it.

## Low CPU (the owner's machine runs hot)

The npm scripts already run at low priority (`nice -n 10`) with few workers: engine tests 2 at a time, worker tests 1, Vitest `maxWorkers: 2`, fallow and oxlint 2 threads. Keep it that way.

- Always run tests through the npm scripts or with `nice -n 10`. Never call `vitest`, `node --test`, `fallow` or `oxlint` bare with no worker limit.
- Never raise `--test-concurrency`, `maxWorkers` or `--threads`, and never remove `nice`, to make a run faster.
- Run one suite or gate at a time. Never run two gate runs, or a gate and a watcher, at once. Never start `vitest` in watch mode.
- Prefer the changed test files over a whole suite. Run the full gate once, before a merge.
- Before you finish, check that no test or node process you started is still running (`ps -Ao pid,pcpu,command | grep -E '[v]itest|[n]ode --test'`), and stop it.

## Builds and reviews

- Qwen builds through `jelly task` (`local-qwen` skill). The queue is shared with other repos. Never run `jelly unload` while a run is in the queue.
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

## Roadmap

Facts for the `roadmap` skill:

- The map also has a "V2" section in place of "Later".
- After a server change, restart it: `brain kill`, then `brain serve`. These work with launchd and with the owner's own service script ([docs/service-setup.md](../docs/service-setup.md)).

## Reading code: small outputs only

Reason: big tool output stays in the chat and is read again on every call.

- fallow is the code map. For who imports a file or export, use the `fallow` MCP tools: `trace_file`, `trace_export`, `symbol_impact` before you edit anything exported. Run `audit` on changed files before you finish.
- Read one file at a time. Use `offset` and `limit` for files over 200 lines.
- Every `grep` names a path and ends in `| head -30`.
- Pipe long output (`npm test`, `vitest`, `lint`, `git diff`) through `| tail -20`.
