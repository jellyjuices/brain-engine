# the owner's project playbook

One home for how every project of the owner's is set up, planned, built and kept clean. Skills and repos point here. They do not copy it.

## Files

| File                                 | Read it when                                                               |
| ------------------------------------ | -------------------------------------------------------------------------- |
| [workflow.md](workflow.md)           | You plan, build, review, land or report on work in any repo                |
| [repo-standard.md](repo-standard.md) | You start a repo, or add or change agent config, gates, docs or versioning |
| [migrate-repo.md](migrate-repo.md)   | You bring an older repo up to the standard                                 |
| [mocks.md](mocks.md)                 | You show the owner a new screen, feature or redesign for approval          |

## Which rule wins

1. The repo's intent docs (`docs/intent/`). They say what the product is.
2. The repo's `AGENTS.md`, `.claude/CLAUDE.md` and `.claude/rules/`. They hold the repo's facts and its exceptions.
3. This playbook.
4. A skill's defaults.

A repo rule that differs from the playbook must say so in one line, with the reason. Otherwise fix the repo to match.

## One fact, one home

Each fact lives in one file. Every other file links to it. When you find the same rule in two places, keep the copy in its home. Replace the other with a link.

| Fact                                                                                 | Home                                                                     |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------ |
| How Claude thinks and writes to the owner, rules for every repo                      | `~/.claude/CLAUDE.md`                                                    |
| The project life cycle, builder choice, roadmap format, build loop, landing, wrap-up | `workflow.md`                                                            |
| Repo layout, agent files, gates, versioning, decisions log                           | `repo-standard.md`                                                       |
| Mocks: when, labels, states, hand-off, feedback                                      | `mocks.md`                                                               |
| Status report format                                                                 | `status-update` skill                                                    |
| Placing, briefing and launching several agents                                       | `orchestrate-subagents` skill                                            |
| Code style                                                                           | `clean-coding` skill                                                     |
| Local builder: presets, step sizes, limits                                           | jelly: `presets.yaml`, explained in `jelly-agent/docs/design/presets.md` |
| Local builder briefs, `jelly task`, `jelly land`                                     | `local-qwen` skill and its `references/`                                 |
| Claude agent brief templates                                                         | `project-cycle/references/briefs/`                                       |
| Which Claude agent does what                                                         | the agent files in `~/.claude/agents/` and a repo's `.claude/agents/`    |
| A repo's parts, invariants, commands, words                                          | that repo's `AGENTS.md`                                                  |
