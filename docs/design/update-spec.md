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
- The feed address is `BRAIN_UPDATES_FROM=<owner>/<repo>` in `<brain>/.config/env`. Setup writes it from the git remote, or from `release.json` inside a release. The repo holds no address. A fork points at itself.

## The update: one tap

Settings shows "Update ready: 0.141.0", the notes, and **Update**. Any paired, unlocked device can tap it. It is not an MCP tool (`mcp: false`).

1. Download the tarball and check it against `SHA256SUMS`. A mismatch stops here.
2. Unpack to `<engine>/releases/<version>/` and run `npm ci` there.
3. Stop `brain serve`, then run `brain migrate --all --write` of the new version.
4. Install each launchd job file whose template changed, for the jobs that this home server has. Then point `<engine>/current` at the new folder and start `brain serve`. The paths come from the installed job files, so they never change. A job that is not installed stays out. A changed `com.brain.update` file loads at the next daily check, so the update does not stop itself.
5. Check `/api/health` on the new server and start the changed jobs. On a failure, point `current` back, put the old job files and the notes back, restart, and show why in owner words. The old job files stay in `.brain/update-jobs/` until the update ends.
6. Apply `worker/schema.sql` to the online database, then redeploy the Worker and the app (and rebuild the menu bar app). When the schema fails, no deploy runs. The tap is the owner's go for this deploy.
7. Keep the last two versions. Delete older ones.

The app shows each step and its state, like a job ([jobs-spec.md](jobs-spec.md)).

## API

| Route                    | What it does                                                                                                                                         |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/update`        | `{ current, latest?, notes?, checked?, checkFailed?, ready, source, run? }`. `source` is `release` or `git`. `checked` is the last check that worked |
| `POST /api/update/check` | Runs the check once. Same answer                                                                                                                     |
| `POST /api/update`       | `{ version }`. Starts the update. Refused for a git checkout, for a version that is not `latest`, and when one runs                                  |
| `POST /api/update/app`   | Runs only the last step again, after `appFailed`                                                                                                     |

`run` is `{ to, step, state, reason?, finished? }`, kept in `.brain/update-run.json`, so the new server can read what the old one started.

- `step`: `download`, `install`, `migrate`, `restart`, `check`, `app`.
- `state`: `running`, `done`, `failed` (the old version is back) or `appFailed` (the home server is on the new version, the devices keep the old app).
- `reason`: one short sentence in owner words.

## Screen

Built in `app/src/screens/settings/`. Look at the stories "Screens / Settings" (the real screen with made-up answers) and "Screens / Settings / Update steps". The owner said to build it and give feedback after (2026-12-23).

- The "App" section becomes "Home server" (version, Check now, update) and "This device" (today's reload, now named "Reload").
- "Update ready" is a row. A tap opens a sheet with the notes, "Update" and "Not now".
- The steps show on the page, not in the sheet, so the owner can leave and come back.
- While the server restarts, the screen keeps the last step it knew and asks again. It shows no offline or error row. After 2 minutes it says that this takes longer than usual.
- The device keeps the last answer of a run in progress, so the steps still show when the owner comes back during the restart.
- The screen asks every 3 seconds during a run, and only then. Without a run it reads once when it opens, and again when the device is back online.
- The "Updated to" row stays for one day.
- A git checkout has no Update. A second row, "Latest version", has Check now.

## What it never does

- Update with no tap. An update runs code on the owner's home server, so the owner says yes each time.
- Touch the brain folder or `.config/`, except through `brain migrate`.
- Update an engine that is a git checkout. Settings then says "This engine is a git checkout. Update it with git." This keeps the owner's own work safe.

## Answered questions

1. Can `npm ci` run with no build tools on a new Mac? By inspection, yes: every install script uses a prebuilt binary. Not tested on a clean Mac.
2. Does the restart of `brain serve` from inside a request need a helper job? Yes. launchd stops the whole process group of `brain serve`, so the update cannot run inside it. `com.brain.update` is a launchd job with no timer. `ops/setup.sh` installs it for a release. The route saves the asked version in `.brain/update-run.json` and starts the job with `launchctl kickstart`. The job runs `brain update --run` from the real folder of the old version, so the switch of `current` does not change the code that runs. A lock on `.brain/update-lock.db` lets only one update run. The system frees the lock when a process dies, so a dead run does not block the next one.
3. What happens when the update process dies, for example after a power loss? The job `com.brain.update` also runs at login and after a crash. When it finds a run that is `running` but dead, it starts the server and the held jobs, and saves the run as `failed` or `appFailed`, with "The update stopped before it ended. Try again." It never goes on with that update by itself: the owner taps again. With nothing to do, it ends at once. `brain update --run` exits with 0 also when the update did not work, because launchd starts the job again after any other exit code.

## How the notes stay safe

- The old server stops before the notes change. It stays on during the download and the install.
- The jobs `com.brain.pull` and `com.brain.daily` are held from just before the notes change until the check or the roll back ends. The update waits up to 2 minutes for a run of theirs to end, and never stops one halfway. Adds from devices wait in the Worker. Every way out loads the jobs again. If the update process dies, the update job runs again after the crash or at the next login. It starts the server and loads the jobs, also when the owner's own script had turned them off.
- `current` points at the new version only while the notes have its changes. The notes change before the switch, and a roll back switches before it takes the notes back. So a run that dies between the two reads as `failed`, and the next update runs every step.
- The brain's git gets a commit of what is there, then one commit with only the files that `brain migrate --all --write` put in the log. A note that the owner saves in those seconds stays out of it, so a roll back keeps the owner's words. Two exceptions: a note that the migration and the owner both changed goes in whole, and when the migration fails the commit takes every changed file. Git keeps the text in both. A roll back reverts only that second commit. When only `.log.jsonl` is in conflict, the log stays as it is and the notes go back. Any other conflict stops the revert.
- When the notes cannot go back, or the changes cannot be saved in git, the reason says that some notes kept the changes of the new version.
- `brain migrate config`, `areas-general` and `mindset` do not run in an update. `config` moves keys that git does not hold, and the tunnel job needs `ops/setup.sh` after it. The other two can change or delete what the owner wrote.
