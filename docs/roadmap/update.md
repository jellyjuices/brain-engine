# Track UP: Update from Settings

**Intent:** a new version reaches every owner with one tap, with no git and no Terminal. The check costs almost nothing. Spec: [update-spec.md](../design/update-spec.md). Intent: [settings.md](../intent/settings.md) aim 6.

**Done when:**

- The daily job makes one conditional request a day for the latest release, and none when there is no network. Nothing else calls out.
- Settings shows the version, "Update ready" with the notes when there is one, and "Check now".
- Update checks the tarball's checksum, installs it beside the old one, migrates, restarts, checks health, and redeploys the Worker and the app. A failure puts the old version back and says why.
- The launchd jobs keep working across an update, with no path change.
- An engine that is a git checkout is never updated. Settings says to use git.
- `ops/start.sh` installs from a release, so a zip and a clone work the same.

| #    | Step                                                                                                                                                                                                                   | Size   | Needs     |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | --------- |
| UP3b | `setup.sh` writes `BRAIN_UPDATES_FROM` to `<brain>/.config/env`, from the git remote or from `release.json`. Until then the daily check does nothing                                                                   | Small  |           |
| UP4  | `brain update`: download, checksum, install, switch, migrate, restart, health check, roll back. After a roll back, delete the failed version. The tarball has one top folder and no `node_modules`. Split before brief | Large  |           |
| UP5  | Settings: "Update ready", notes, Check now, Update with each step's state. Redeploys the Worker after UP4                                                                                                              | Medium | mock, UP4 |
| UP6  | `ops/start.sh` installs from the latest release                                                                                                                                                                        | Small  | W4        |

**Now:** `ops/release.sh` makes a release (the owner runs it; it has never run). `brain update --check` runs in the daily job and `GET /api/update` reads its file. `engine/src/core/engine-layout.ts` tells a checkout, a release install and a plain copy apart, and moves `current`. UP5 needs words for a plain copy.

Links: first run is [W](no-domain.md). The menu bar app rebuild joins UP4 after W10.
