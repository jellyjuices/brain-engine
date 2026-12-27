# brain-engine

The code behind a second brain project: plain Markdown notes in a folder of your own, and the tools that add, find and sort them. The notes live in a separate folder with its own git.

## Start on the home server

The home server is the one always-on machine that holds your notes. Setup runs on macOS today.

```
git clone <your fork URL> ~/Git/brain-engine
cd ~/Git/brain-engine
ops/start.sh
```

`ops/start.sh` asks before it installs what is missing (Homebrew, Node and `cloudflared`). It then asks where your notes live (the default is `~/brain`), starts the server, keeps the home server awake and opens the app. A second run changes nothing that is there already. `ops/start.sh --dry-run` prints each step.

It runs `ops/setup.sh` for you. For the optional parts, run `ops/setup.sh` yourself. To skip the question about your notes, run `ops/setup.sh --brain <folder>`. Run `brain doctor` to see each part of the setup as set, not set or broken, with the fix.

Setup fills an empty folder from `starter/`, writes `~/.config/brain/env` (where Node, the engine and the brain are) and the brain's hidden `.config/` folder, puts `brain` on your PATH, makes the brain folder a git repo, and loads the background jobs. When you run it yourself, it then offers the optional parts below, one question each. Run `ops/setup.sh --help` for options. Run it again after you move the engine, so the jobs find the right paths. It never overwrites a file in your brain folder unless you pass `--force-agent-files` or `--update`.

### Update

After you pull a new version of the engine, run:

```bash
ops/setup.sh --update
```

It installs the packages, replaces the agent files in your brain (`AGENTS.md` and `.claude/`) with the new ones, and restarts the jobs. It asks nothing. Your notes, keys and settings stay as they are. To add a key, voice, a plugin or the phone app later, run `ops/setup.sh` with no option.

### Tools

Setup checks these tools and prints the command to get a missing one. Run `ops/setup.sh --dry-run` to see the checks and what setup would do, with no change outside this repo.

| Tool                | For                               | Needed                                              | Get it                                                          |
| ------------------- | --------------------------------- | --------------------------------------------------- | --------------------------------------------------------------- |
| git                 | Everything                        | Required                                            | `xcode-select --install`                                        |
| Node 22.18 or later | The engine and the app            | Required                                            | `brew install node`                                             |
| Homebrew            | The `brew` commands in this table | Optional                                            | [brew.sh](https://brew.sh)                                      |
| A model server      | The home helper (a local model)   | Optional                                            | See "Home helper" in [phone-setup.md](docs/phone-setup.md)      |
| whisper.cpp         | Voice                             | Optional                                            | Setup runs `brew install whisper-cpp` when you say yes to voice |
| SwiftBar            | To-dos in the menu bar            | Optional                                            | `brew install --cask swiftbar`, then run setup again            |
| cloudflared         | The app on your devices           | Only for [docs/phone-setup.md](docs/phone-setup.md) | `brew install cloudflared`                                      |
| wrangler            | The app on your devices           | Only for [docs/phone-setup.md](docs/phone-setup.md) | `npm i -g wrangler`                                             |
| openssl             | The app on your devices           | Only for [docs/phone-setup.md](docs/phone-setup.md) | `brew install openssl`                                          |

The app on your devices also needs a Cloudflare account and a domain. See [docs/phone-setup.md](docs/phone-setup.md).

### Where settings live

Secrets and machine settings live outside the repo, in the brain's hidden `<brain>/.config/` folder. Git in the brain ignores it. An older setup keeps them in `~/.config/brain/` until you run `brain migrate config --write`. Templates for each file are in `ops/config/`: `env.example`, `relay.env.example` (adds from your devices) and `web.env.example` (deploys). For the Worker, copy `worker/.dev.vars.example` to `.dev.vars`.

Add, find and tick to-dos in the app. AI helpers use the MCP server at `/mcp`, inside `brain serve`. The `brain` command is for upkeep and intake only; `brain help` lists what it does.

The home server holds the one copy of the notes. Your devices send adds to it.

## What is here

| Path       | What it is                                                                                                                                                                        |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `engine/`  | The `brain` command and `brain serve` (TypeScript on Node, `node:test`): `bin/`, `src/`, `test/`, `shared/` (code the app also reads) and `migrations/` (one-off note migrations) |
| `app/`     | The app for your devices and the menu bar (Vite, React), with its design tokens and Storybook                                                                                     |
| `worker/`  | The Cloudflare Worker: relay for adds from your devices, proxy to the home server                                                                                                 |
| `ops/`     | Everything that sets up or runs on the home server: `setup.sh`, `daily.sh`, `launchd/`, `swiftbar/`, `config/` templates, `scripts/` for the gates, `hooks/` for git              |
| `starter/` | What a new brain folder gets                                                                                                                                                      |
| `docs/`    | Intent, plan, design and setup docs                                                                                                                                               |

## Docs

- What each part is for: [docs/intent/README.md](docs/intent/README.md)
- The app on your devices and the tunnel: [docs/phone-setup.md](docs/phone-setup.md)
- Optional, your own service manager or a server that is not local: [docs/service-setup.md](docs/service-setup.md)
- Rules for AI helpers working on this code: [AGENTS.md](AGENTS.md)

## Upkeep

- Every day at 07:00 the daily job indexes and checks the notes, and commits the notes with `git add -A`. If the home server is asleep, it runs on wake.
- `ops/launchd/status.sh` runs `brain doctor`: each part of the setup as set, not set or broken, with the fix.
- Logs: `~/Library/Logs/brain/`.
- A push runs the gates first. The hook in `.git/hooks/pre-push` runs `npm run gates:full` and stops the push if a gate fails. `npm install` at the root copies it there from `ops/hooks/pre-push`.
- `npm run gates` at the root is the quick set: every test, typecheck, lint, format and size gate, plus a fallow audit of the files changed since `main`.
- `npm run gates:full` adds a fallow check of the whole repo against the baselines in `ops/fallow/`, the build and the privacy grep. The grep reads private words from `<brain>/.config/privacy-words.txt` (template: `ops/config/privacy-words.example.txt`).
- The notes' git history is the backup. There are no backup tarballs or backup folders.

## Licence

MIT. See [LICENSE](LICENSE).
