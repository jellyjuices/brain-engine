# Rules for AI helpers in brain-engine

This repo is the code for a second brain. The notes live in a separate brain folder with its own git. Talk to the owner in plain, simple words, one idea per sentence, active voice. No em dashes. Canadian English.

## How the parts fit

| Part                 | Where                                                       | Notes                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| -------------------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `brain` command      | `engine/bin/brain.ts`, `engine/src/`                        | Upkeep and intake only: index, check, serve, kill, pull, migrate, swiftbar, update, intake, thread, doctor, guard. Adds, to-dos and Find go through `brain serve`. Rules: [brain-cli.md](.claude/rules/brain-cli.md)                                                                                                                                                                                                                                              |
| `brain serve`        | `engine/src/interface/server*.ts`                           | HTTP server for the app and the menu bar. The MCP server for agents runs at `/mcp` inside it, on the home server. A route marked `mcp: false` in `routes/table.ts` is not a tool, and the agent token gets 403 on it                                                                                                                                                                                                                                       |
| Shared modules       | `engine/shared/`                                            | The to-do line and search code. The engine and the app both read it. The app imports it as `@shared`                                                                                                                                                                                                                                                                                                                                                       |
| App for your devices | `app/`                                                      | Stack: Vite, React 19, TypeScript, CSS Modules on the design tokens. Its design tokens are in `app/tokens/` and its Storybook is `npm run storybook` at the root. Rules: [design-system.md](.claude/rules/design-system.md), [web.md](.claude/rules/web.md), [web-ui.md](.claude/rules/web-ui.md), [web-tests.md](.claude/rules/web-tests.md). For a preview on a small screen, loaded for web UI work: [phone-preview.md](.claude/rules/phone-preview.md) |
| Worker               | `worker/`                                                   | Deploy values come from `<brain>/.config/web.env`. See [docs/phone-setup.md](docs/phone-setup.md)                                                                                                                                                                                                                                                                                                                                                          |
| Jobs                 | `ops/launchd/*.plist`, `ops/daily.sh`, `ops/swiftbar/`      | Templates; `ops/setup.sh` fills the `__WORDS__`                                                                                                                                                                                                                                                                                                                                                                                                            |
| Machine setup        | `ops/setup.sh`, `ops/config/`, `ops/scripts/`, `ops/hooks/` | Setup, config templates, the gate scripts and the git hook                                                                                                                                                                                                                                                                                                                                                                                                 |
| New brain            | `starter/`                                                  | Copied into an empty brain folder by `setup.sh`                                                                                                                                                                                                                                                                                                                                                                                                            |

Where it runs: one always-on home server holds the one copy of the brain. The owner's devices send adds and edits to it. Today the home server runs on macOS (launchd jobs, SwiftBar).

Intent for every part: [docs/intent/README.md](docs/intent/README.md). When the intent and the code disagree, the intent wins: change the intent doc first.

Plan and state of the work: [docs/roadmap.md](docs/roadmap.md). Screen behaviours and specs: the files in `docs/design/`, such as [add-panel-behaviours.md](docs/design/add-panel-behaviours.md).

The root holds six folders and no code: `engine/`, `app/`, `worker/`, `ops/`, `starter/` and `docs/`. Put a new file inside one of them, not at the root.

One `package.json` at the root holds every dependency and every script. `npm install` at the root makes the only `node_modules`. There is one `package-lock.json`. Never add a `package.json` or run `npm install` inside `engine/`, `app/` or `worker/`. The install also copies `ops/hooks/pre-push` into `.git/hooks/`.

## Invariants

- **The brain folder comes from config.** `brainHome()` in `engine/src/core/home.ts` reads `BRAIN_HOME`, then `~/.config/brain/env` (or `$BRAIN_CONFIG/env`). That file holds only `NODE`, `BRAIN_HOME` and `BRAIN_ENGINE`. There is no default path. Reason: the engine runs against any owner's folder.
- **Keys live in the brain's `.config/`.** Tokens, `env` keys, `web.env`, `relay.env`, `outside.env` and `cloudflared.yml` live in `<brain>/.config/`, mode 700, found by `configDir()`. The brain's `.gitignore` holds `.config/`, and its agents may not read it. `$BRAIN_CONFIG` overrides the folder. Before `brain migrate config --write`, the engine reads the old `~/.config/brain/`. Reason: the owner wants one folder for the brain and its keys.
- **No personal data in this repo.** No names, domains, ids, tokens or paths of a real owner. Deploy values live in `<brain>/.config/`. Reason: anyone can fork the engine.
- **Tests never touch a real brain.** They build a temp folder from `starter/` with `engine/test/fixture.ts`.
- **Background jobs call Node by a fixed path.** `setup.sh` stores the real path, never a version manager's shell path.
- **`starter/` is a template.** Change it when every new brain should get the change. It never holds an owner's notes.

## Hard rules

- **Never deploy.** Do not run `npm run deploy`, `wrangler deploy` or `ops/go-live.sh`. Reason: a deploy is public. The owner does it. `refuse-under-agent.mjs` and `.claude/settings.json` block it too.
- **Commit by path. Never push to `main`.** The owner pushes `main`. A push to any other branch is fine.
- **Work lands in `staging`. Never open a pull request.** Work merges from `staging` to `main` only when the owner says yes. See `.claude/playbook/workflow.md`, "Staging branch".
- **Never edit a brain folder from here** except through `setup.sh` or the `brain` command.
- Never run a dev server or Storybook, except as [phone-preview.md](.claude/rules/phone-preview.md) says. Verify with typecheck, lint, tests and build.
- **Bump the version once per merge into `main` that changes code** in `engine/`, `app/`, `worker/` or `ops/`. A direct commit on `main` counts as a merge. Step commits on a branch do not bump. The version lives in the root `package.json`, and the app shows it in Settings.
  - A normal change bumps the second number: `npm version minor --no-git-tag-version` (0.3.0 to 0.4.0).
  - A release or a big change, only when the owner says so, bumps the first number: `npm version major --no-git-tag-version` (0.9.0 to 1.0.0).
  - The third number stays 0.
  - A commit that changes only docs or agent files does not bump.
  - Stage `package.json` and `package-lock.json` with the change. Agents that do not commit do not bump. The one who commits bumps once.

## Working alongside other agents

- Re-read a file right before you write it.
- Change files with the Edit and Write tools. Do not edit files with sed, heredocs, Python or Bash scripts.
- Stage only your own files, by path. Never `git add -A` or `git commit -a`. Never stash, reset or check out over files you did not change.
- A failing gate in a file you did not touch is likely another agent's work. Say so in one line.
- The one exception: the daily job (`daily.sh`) runs `git add -A` in the brain folder to commit the notes. Reason: the notes' git history is their backup.

## Work docs

- Delete a superseded doc. Do not archive it. Git keeps the history.
- No backup tarballs and no backup folders. Git is the backup.
- Delete a tracked file with `git rm`, never with `rm` (owner, 2026-12-28). A builder does not delete a mock or a replaced file: it takes every import away and lists the file in its report. The lead deletes it at the merge.
- For who imports what, use fallow, the code map. Do not use code-review-graph.

## When the owner says yes

An owner yes, pick or answer that lives only in a chat is lost. In the same turn, before you do anything else with it:

1. **Roadmap:** update [docs/roadmap.md](docs/roadmap.md) and the track file. Take the answered row out of For the owner, clear its letter from the Needs cells, and update State, Next and the Updated date.
2. **Spec or intent:** write the answer into the spec or intent doc it changes. A mock round whose feedback is all applied is final, with no second yes. For a mock, do "When the owner approves" in `.claude/playbook/mocks.md`.
3. **Log it:** `npm run decision -- owner --by "<you>" --area <track> --decision "The owner approved ..." --links <files>`
4. **Commit** those files by path in one docs commit that names the approval.

Before you list an ask for the owner, look for the answer in the roadmap and the decisions log (`npm run decision -- last 20`). A hook (`ops/hooks/owner-answer.mjs`) shows these steps when a message reads like a yes.

## Before you end a turn

- The owner answered something: the four steps above are done.
- You made a major choice: it has an entry (next section).
- `npm run decision -- untold` prints nothing. If it prints lines, tell the owner each one, then run `npm run decision -- told`. A Stop hook (`ops/hooks/tell-owner.mjs`) holds the turn once until you do.
- Every step you started, queued or landed shows its new state in the roadmap.

## AI decisions

[docs/ai-decisions.json](docs/ai-decisions.json) is the running list of major decisions an AI agent takes here, and of each owner yes. It is not the brain's own decision notes.

- **Never read or edit the file by hand.** It is long. Use the script, which picks the next id and the date and checks the file:
  - `npm run decision -- add --by "<agent and role>" --area <track or part> --rank high|medium|low --decision "..." --why "..." --links path,path`
  - `npm run decision -- owner ...` for an owner yes (above). `last [n]`, `untold`, `told`, `check` (in `npm run check`).
- **Add an entry** for each major choice you make that the owner did not spell out: an API shape or data format, a new or deleted file, folder or dependency, an engine behaviour, a process change, or anything hard to undo. Skip choices a reviewer would call obvious.
- **No design entries.** Screen layouts, flows and words on screen never go here. The owner checks them in mock stories before they reach the app.
- **Rank:** `high` changes structure, tech or a data format, deletes something, or is hard to undo. `medium` changes how a part works inside and is easy to undo. `low` is process or naming.
- **A rule for agents goes in this file or a skill, not only in an entry.** No agent reads old entries.
- Builder agents that do not commit report their decisions to the agent that commits. That agent writes the entries.
- Never delete an entry. If the owner reverses one, add a new entry that says so.

## Words the owner sees

Use only these words in any screen, menu, help text or agent doc: **add, done, move, delete, archive, search, pick, to-do, note, subject, goal, decision, sort, view, priority, journal, intake, resource, plugin, Inbox, When, About what.** Never say absorb, triage, loop, outcome, drop, park, schedule, snooze, force push, unable, choose, enter or lens. Use the full form: "could not", never "couldn't". Code names may still use them. The list and the meaning of each word come from [docs/intent/README.md](docs/intent/README.md).

Name machines by their role, not their brand. The engine is for anyone, on any hardware.

- **home server**: the one always-on machine that holds the brain. Never "the Mac" or "the Mac mini".
- **your devices**, **this device**: what the owner adds and reads from, such as a phone, laptop or tablet. Never "the phone" or "the laptop" when any device fits.
- Keep a brand or platform word only where the fact is true for that platform: `launchd`, SwiftBar, `setup.sh` on macOS, a test run on a named machine.
- Code names may keep `mac` or `phone`. Words on a screen, in help text, in an error and in a doc follow the rule.
