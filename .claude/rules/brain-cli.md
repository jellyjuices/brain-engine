---
description: Rules for the brain command code in engine/ (TypeScript on Node, node:test).
paths:
  - "engine/**"
---

# brain command code

- The `brain` command holds only what jobs, hooks and intake run: index, check, serve, kill, pull, migrate, swiftbar, update, intake, thread, doctor. Add new features as `brain serve` routes, not new commands. Intake and thread leave once MCP has tools for them.
- `brain update` (`src/update/`) installs a release. The old version runs it, from its own real folder, so a new `current` link does not change the code that runs. It calls one command of the new version: `brain migrate --all --write`. Keep that command. The route only writes `.brain/update-run.json` and starts the launchd job `com.brain.update`, which runs `brain update --run`. Reason: launchd stops the whole process group of `brain serve`.
- Every migration in `MIGRATIONS` must be safe to run twice, because each update runs them all. `config` is the exception (`BY_HAND`): it moves keys that git does not hold, so a roll back could not undo it, and the tunnel job needs `setup.sh` after it.
- A launchd job that writes notes or commits the brain goes in `NOTE_WRITERS` (`src/update/held-jobs.ts`). An update holds those jobs while the notes change, so a roll back takes back only the migration. The app step of an update applies `worker/schema.sql` before each deploy, so every line of that file must be safe to run twice.
- Fetch, npm, launchctl, wrangler and git in the brain go through one `Outside` in `src/update/outside.ts`. Tests replace it. No test runs a real update.
- `brain migrate <name>` runs one change to an old brain: `areas-general`, `mindset`, `config` or `goals`. It shows the changes first, and `--write` applies them. `goals` changes subgoals, `later`, stop dates and dates in words to the new form, as one change with one undo.
- `brain doctor` (`src/core/doctor.ts`) lists each part of the home server setup as set, not set or broken, with one fix line for each part that is not set. It exits 1 only when a required part is not set: Node, git, the brain folder, `env` or `brain serve`. Jobs, SwiftBar, the home helper, relay, tunnel, `web.env` and voice are optional. Each check is a pure function. The shell calls and the health fetch go through one `Runner`, so tests fake them. `bin/brain.ts` runs it before `main`, because it must work when no brain folder is set. `ops/launchd/status.sh` calls it.
- Run the checks from the repo root: `npm run test:engine`, `npm run check`. Paths below are inside `engine/`.
- `npm run size` warns on a file over 200 lines and fails on a file over 400 lines. A file a little over 200 is fine. Split a file before it reaches 400. Never raise the limit.
- Tests never read or copy real notes. Build blank notes with `test/fixture.ts`. Reason: notes are private and other agents change them.
- A test failure in a file you did not touch is likely another agent's work. Say so in one line. Do not fix or revert it.
- Never run `npm run deploy` here. Reason: it deploys the public Worker. The owner does it.
- No comments in code. A good name says what the code does. Put the reason in this file or in `docs/intent/`.

## brain serve and MCP

- `brain serve` is JSON over `node:http` on loopback only. Every `/api/` route except `/api/health` needs `Authorization: Bearer <token>`. The Worker sends the owner token. Your devices never hold it. Helpers send the agent token.
- The agent token is a second bearer token beside the server token in the brain's `.config/`. The server reads the file on each call, so a new token or a revoke works at once, with no restart. An agent may call every route except the owner-only ones (making or revoking the token), inside a rate limit.
- `POST /mcp` takes only the agent token. The owner token does not open it. Reason: an agent is always the `agent` caller, so owner-only routes stay shut and the agent rate limit always applies. `/mcp` and `/api/` share one `RateLimit` object.
- `/mcp` refuses a browser page on another site (DNS rebinding). Agents send no `Origin`.
- MCP over Streamable HTTP is stateless and dual-era. Modern (2026-07-28 spec): every request carries its version in `_meta` and mirrors it in headers, with no handshake. Legacy (2025-11-25 and earlier): `initialize`, then plain requests, and no session id is minted. Legacy stays because most agent clients still open with `initialize`. `Mcp-Name` may arrive as `=?base64?...?=` when the name is not plain ASCII.
- One MCP tool per route in `routes/table.ts`. Owner-only routes and routes with `mcp: false` are left out. Reason: each tool costs tokens in every agent session. A tool's description is `summary` then `use`, under 30 words together. A call runs the route's handler in process, wrapped as `server.ts` wraps it: snapshot, re-index, check. A result is capped at `MAX_RESULT` bytes.
- In `mcp/schema.ts`, wrap a required field in `req()` and leave an optional one bare. The compiler checks both ways against the request type, so a field added to `api-types.ts` without a schema change does not build.
- After every write, `server-check.ts` re-indexes and checks the notes the write changed. The check reports and never rejects: the write is already on disk and logged, so the owner can undo it. The issues ride on the answer as `check`, only when there are some, with the id of the change so the caller can undo exactly it.
- A device reaches note folders only. `sources/` and hidden folders stay out, and `.archive/` reads only. Verbs throw plain `Error` for things like "No open to-do matches"; the server turns those into 400.
- The changes feed carries `vectors` only for entries embedded since `since`, int8 in base64. A new `model` means fetch all again. `brain pull` and the SwiftBar plugin look for Node in the usual places, because SwiftBar starts plugins with a short PATH.
- A body save (`PUT`) sends `base`, the hash the caller read. A stale `base` gets 409 with the note as it is now.
- Routes that make a note return the existing one when the type and title (or `client_id`) match, so a retry makes no copy. A draft lives in `.brain/drafts/<id>.json`, made by brain and never a note. An add, sort or make with `draft_id` clears it.
- On the home server, the app at `http://127.0.0.1:8787/` opens with no password. The notes are plain files here, so a password adds nothing. The gate is an `HttpOnly`, `SameSite=Strict` cookie made from the token. It counts only when the request came straight to loopback: the `Host` is a loopback name (blocks DNS rebinding), no Cloudflare or proxy headers (the tunnel also connects from 127.0.0.1, so it never gets the app or the cookie), and a write carries this exact `Origin`. There is no service worker on the home server copy, so it always loads fresh from disk.
- `brain swiftbar` prints one line: the scribble icon and the inbox count. The whole menu is the web app from `brain serve`, so it needs no internet and no password. `BRAIN_WEB_URL` points it at another copy. Only the background server asks SwiftBar to redraw. Tests and `--foreground` runs never touch SwiftBar.
- `brain kill` unloads and disables `com.brain.serve` and `com.brain.tunnel`, so they stay off after a restart until `brain serve`. The pull job is left alone: adds from your devices wait in the Worker either way.
- With `BRAIN_PITCHFORK=<path to pitchfork>` in `<brain>/.config/env`, Pitchfork runs the server, the tunnel and the pull job as `brain-serve`, `brain-tunnel` and `brain-pull`. The owner writes them in `~/.config/pitchfork/config.toml`. `core/job-control.ts` turns each `launchctl` call for these three into the Pitchfork call, so send every job call through it and never call `launchctl` directly. Reason: a direct call lets `brain kill` say off while the job still runs. When Pitchfork does not answer, a job counts as on. The plists stay on disk and disabled. The daily job stays in launchd, because launchd runs a missed job on wake and Pitchfork does not.
- `brain-serve` in Pitchfork sets `XPC_SERVICE_NAME=com.brain.serve`, so the server knows it is the background one.
- `.log.jsonl` is append only. One write is one entry, so one undo takes it all back. Undo refuses when the newest change cannot be undone, and checks every step before any file changes. A move writes the new file first, then removes the old one.
- `brain pull` writes each item (skipping ones already on disk), then acks. Write always comes before ack.
- `BRAIN_TODAY` overrides today for tests.
