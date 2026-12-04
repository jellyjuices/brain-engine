# Track H: Easy setup

**Intent:** a new owner pulls the repo and it sets itself up, with little tech knowledge. See [system.md](../intent/system.md). Every other track keeps this true: a step that adds a tool, a value or a job also updates `ops/setup.sh` (see the roadmap rules).

**Done when:**

- `ops/setup.sh --brain <empty folder>` alone gives a brain folder, `~/.config/brain/env`, the `brain` command, and `brain serve` answering at `127.0.0.1:8787/api/health`. No other step.
- Every missing tool (git, Node, Homebrew, SwiftBar, cloudflared, wrangler, Ollama) gets one plain line with the exact command to get it.
- A failed `npm install`, build, git commit or `launchctl` call prints what failed and the log path. No raw tool error ends the run.
- A second run of `ops/setup.sh` changes no file in the brain folder and keeps every other key in `env`. A test checks it.
- `brain doctor` lists each part as set, not set or broken, with the fix line. It exits 1 only for a required part.
- The last line of `ops/setup.sh` prints the app address and opens it.
- The owner never makes a token or secret by hand. `ops/phone.sh` makes or copies all of them.
- `ops/phone.sh` writes `web.env` and `relay.env`, creates the D1 database, applies `worker/schema.sql` and sets the four Worker secrets.
- The README start block is three commands or fewer and names every tool with how to get it.
- No file in `~/.config/brain/` needs a hand edit.

**Limits:** agents never run `go-live.sh`, `npm run deploy` or `wrangler deploy` (AGENTS.md). No new npm dependency. Scripts run on the macOS default bash 3.2. No personal data in templates. Owner words on screen (no "triage", "loop").

**Now:** setup.sh works on macOS only (launchd, SwiftBar). It checks Node and SQLite, never git or Homebrew. The phone part is a hand-written doc (`docs/phone-setup.md`) and `ops/go-live.sh`.

| # | Step | Size | Needs |
| --- | --- | --- | --- |
| H1 | `ops/setup.sh`: a `check_tools` before `check_node` (line 190). It names git (and the Xcode tools prompt), Homebrew and Node, each with its command. A missing Node with Homebrew present asks "Install Node now? [y/N]" and runs `brew install node`. Never runs the Homebrew installer | Small | none |
| H2 | `ops/setup.sh` `install_packages` (lines 66, 71): send `npm install` and the build to `~/Library/Logs/brain/setup.log`. On failure, `stop` with the last 10 lines and the log path | Small | none |
| H3 | `ops/setup.sh` `init_git` (line 141): set a local `user.name` and `user.email` in the brain repo when git has none, so the first commit never fails. `load_job` (line 159): on a `launchctl` error, `stop` with a plain line and the log path | Small | none |
| H4 | `ops/setup.sh` `link_swiftbar` (line 177) and `ask_helper` (lines 116 to 123): say `brew install --cask swiftbar` and `brew install ollama` as optional. After a yes, offer to run `ollama pull <tag>` when `ollama` exists | Small | none |
| H5 | `ops/setup.sh` lines 46 and 201: with no `--brain` and a terminal, ask "Where should your notes live? [~/brain]". End with the app address, `open http://127.0.0.1:8787`, and one line on what the app and the menu bar do. Before that, `setup.sh` asks "Set up the phone app now? [y/N]", default no, and calls `ops/phone.sh` on yes | Small | none |
| H6 | `brain doctor`: new `engine/src/core/doctor.ts` and a case in `engine/bin/brain.ts`. Checks Node, git, brain folder, `env`, serve health, each job (`launchctl print`), SwiftBar, helper, relay, tunnel, `web.env` keys. Test `engine/test/doctor.test.ts` with a temp config folder. Update `.claude/rules/brain-cli.md` and `ops/launchd/status.sh` to call it | Medium | none |
| H7 | `ops/setup.sh --no-install` flag (skips `npm install` and the build) and `engine/test/setup-rerun.test.ts`: runs setup twice with a temp `HOME`, `--no-jobs`, a temp brain. The second run adds 0 starter files and leaves `env` and the tree unchanged | Medium | H1 to H5 |
| H8 | `ops/phone.sh` part 1: checks `cloudflared` and `wrangler` (names `brew install cloudflared` and `npm i -g wrangler` style fixes), runs the logins, asks for `APP_HOST` and `MAC_HOST`, writes `web.env` and `relay.env`. Makes `RELAY_TOKEN` and `SESSION_SECRET` with `openssl rand -hex 32`. Reads `SERVER_TOKEN` from the server token file. Skips values already set | Medium | H6 |
| H9 | `ops/phone.sh` part 2: `wrangler d1 create brain_inbox`, writes `D1_ID`, applies `worker/schema.sql` (no doc mentions it today), asks the Worker password with a hidden prompt, sets the four secrets from stdin. It stops before the deploy and says "Run `ops/go-live.sh` yourself" | Medium | H8 |
| H10 | `ops/go-live.sh`: replace `sed -i ''` (line 48) with a portable edit, create `relay.env` when missing, show the error from `npm run build` and `wrangler deploy` (lines 43, 44) not `/dev/null`, and check the tunnel with `awk` on the exact name (line 16) | Small | H8 |
| H11 | `README.md` Start section and `docs/phone-setup.md`: a three-command start, a tool list with how to get each, the real clone line, and "you need a Cloudflare account and a domain" up front for the phone. Doc only, no version bump | Small | H1 to H9 |
