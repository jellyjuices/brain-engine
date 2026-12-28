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
6. Redeploy the Worker and the app (and rebuild the menu bar app). The tap is the owner's go for this deploy.
7. Keep the last two versions. Delete older ones.

The app shows each step and its state, like a job ([jobs-spec.md](jobs-spec.md)).

## What it never does

- Update with no tap. An update runs code on the owner's home server, so the owner says yes each time.
- Touch the brain folder or `.config/`, except through `brain migrate`.
- Update an engine that is a git checkout. Settings then says "This engine is a git checkout. Update it with git." This keeps the owner's own work safe.

## Open questions

1. Can `npm ci` run with no build tools on a new Mac? If not, the tarball ships `node_modules`.

## Answered

- The update runs outside `brain serve`, because it restarts `brain serve`. The route starts the launchd job `com.brain.update` once. The job has no timer. `setup.sh` installs it only for an install from a release.
