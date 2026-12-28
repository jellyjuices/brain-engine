# Spec: Update from Settings

**Intent:** a new version reaches every owner with one tap, with no git and no Terminal. The check costs almost nothing. Track: [UP](../roadmap/update.md). Intent: [settings.md](../intent/settings.md) aim 6.

## Today

- Settings has Update, but it only reloads the app on this device (`reg.update()` on the service worker).
- The engine on the home server changes only when the owner runs git, `npm install`, `brain migrate` and a deploy. A non-technical owner cannot.

## What updates where

1. **The engine on the home server**: `brain serve`, the jobs, the migrations. This spec.
2. **The Worker and the app**: redeployed from the home server as the last part of an update. Devices pick up the new app on their next open, as now.
3. **The menu bar app** (W10): rebuilt on the home server by the same update.

## The check: one small request a day

- It runs inside the daily job (`ops/daily.sh`). No new process, no timer, no polling from devices.
- One HTTPS `GET` to the releases feed with the `ETag` saved last time (`If-None-Match`). With no new release, the answer is `304` with no body. One request a day is far under GitHub's limit for requests with no sign-in (60 an hour), so no token is needed.
- It writes `.brain/update.json`: `{ "current", "latest", "notes", "checked", "etag" }`. `GET /api/update` reads that file. It never calls out.
- With no network, it skips and tries the next day. It never retries in a loop.
- Settings, "Check now", runs the same check once.

## Where releases come from

- A release is a GitHub release with a tag such as `v0.141.0`. Its files: `brain-engine-<version>.tar.gz`, `SHA256SUMS` and the notes ("What's new", in owner words).
- The owner makes one with `ops/release.sh`, after the merge into `main` that bumps the version. It runs `npm run gates:full`, builds, packs and calls `gh release create`. An agent never runs it.
- The feed address is `BRAIN_UPDATES_FROM=<owner>/<repo>` in `<brain>/.config/env`. Setup writes it from the git remote, or from `release.json` inside a release. It keeps a line that is already there, also an empty one, which turns the check off. A remote that is not on GitHub writes nothing. The repo holds no address. A fork points at itself.

## The update: one tap

Settings shows "Update ready: 0.141.0", the notes, and **Update**. Any paired, unlocked device can tap it. It is not an MCP tool (`mcp: false`).

1. Download the tarball and check it against `SHA256SUMS`. A mismatch stops here.
2. Unpack in the hidden folder `<engine>/releases/.next-<version>/` and run `npm ci` there, with the Node that setup stored. Then move it to `<engine>/releases/<version>/`. So a folder with a version name is always complete. The next update deletes a hidden folder that a stopped run left.
3. Point `<engine>/current` at the new folder. The launchd jobs call `<engine>/current/...`, so their paths never change.
4. Run `brain migrate <name> --write` for each file in `engine/migrations/` that the new version has and the old one does not. Then restart `brain serve`. With no new file, nothing touches the brain folder.
5. Check `/api/health` until it answers with the new version, for one minute or a little more. On a failure, point `current` back, restart, delete the new version, and show why in owner words. A migration that ran is not undone. So each migration must leave notes that the version before it can read, and must be safe to run twice.
6. Redeploy the Worker and the app with the new version's `npm run deploy` (and, later, rebuild the menu bar app). The tap is the owner's go for this deploy. With no `D1_ID` in `web.env` there is no Worker, and the step is skipped. A deploy that fails puts the old version back too, so the engine and the Worker stay the same version. The whole update refuses to run under an AI helper (`ops/scripts/refuse-under-agent.mjs`).
7. Keep the last two versions. Delete older ones.

The app shows each step and its state, like a job ([jobs-spec.md](jobs-spec.md)).

### Routes and state

| Route | What |
| --- | --- |
| `GET /api/update` | `current`, `latest`, `notes`, `checked`, `blocked` (why this engine cannot update itself, or `null`) and `run` (the last update, or `null`). It never calls out |
| `POST /api/update` | Starts the update to `latest`. The answer is the same shape. 409 with the reason when it cannot start. Owner only |
| `POST /api/update/check` | Check now: one request, then the same shape. 502 when there is no answer. Owner only |

- `run` holds `version`, `from`, `state` (`waiting`, `working`, `done`, `failed`), `made`, `finished`, `reason` (owner words) and `steps`. Each step has an `id` (`download`, `install`, `switch`, `migrate`, `restart`, `health`, `redeploy`, `tidy`) and a `state`, which can also be `skipped`. It lives in `.brain/update-run.json`, not with the helper jobs: those belong to a note, and `brain serve` starts a `working` one again after a restart.
- One update at a time. The update holds a lock on `.brain/update-lock.db`. The system lets go of it when the process ends, so a crash never leaves a lock behind.
- An update that stopped in the middle, such as in a power cut, shows as failed. A new tap goes on from where it stopped when the switch was already made.
- `brain update` runs the same steps in the Terminal. It checks for a release first.
- While device access is off (`brain kill`), an update does not start.

## What it never does

- Update with no tap. An update runs code on the owner's home server, so the owner says yes each time.
- Touch the brain folder or `.config/`, except through `brain migrate`.
- Update an engine that is a git checkout. Settings then says "This engine is a git checkout. Update it with git." This keeps the owner's own work safe. A plain copy, with no versions to switch, says "This engine is a plain copy, so it cannot update itself. Install it from a release."

## Open questions

1. Can `npm ci` run with no build tools on a new Mac? If not, the tarball ships `node_modules`.

## Answered

- The update runs outside `brain serve`, because it restarts `brain serve`. The route starts the launchd job `com.brain.update` once. The job has no timer. `setup.sh` installs it only for an install from a release.
