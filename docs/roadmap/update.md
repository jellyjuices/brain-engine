# Track UP: Update from Settings

**Intent:** a new version reaches every owner with one tap, with no git and no Terminal. The check costs almost nothing. Spec: [update-spec.md](../design/update-spec.md). Intent: [settings.md](../intent/settings.md) aim 6.

**Done when:**

- The daily job makes one conditional request a day for the latest release, and none when there is no network. Nothing else calls out.
- Settings shows the version, "Update ready" with the notes when there is one, and "Check now".
- Update checks the tarball's checksum, installs it beside the old one, migrates, restarts, checks health, and redeploys the Worker and the app. A failure puts the old version back and says why.
- The launchd jobs keep working across an update, with no path change.
- An engine that is a git checkout is never updated. Settings says to use git.
- `ops/start.sh` installs from a release, so a zip and a clone work the same.

**Now:** UP1 to UP3 are with a builder. The UP5 mock is on `staging`. The owner said the build does not wait for feedback on it (2026-12-23).

| #   | Step                                                                                                                            | Size   | Needs    |
| --- | ------------------------------------------------------------------------------------------------------------------------------- | ------ | -------- |
| UP1 | `ops/release.sh`: gates, build, tarball, `SHA256SUMS`, `release.json`, `gh release create`. The owner runs it                   | Small  |          |
| UP2 | `brain update --check` in `daily.sh`: conditional request with the saved `ETag`, writes `.brain/update.json`. `GET /api/update` | Small  |          |
| UP3 | `<engine>/releases/<version>/` and `<engine>/current`. `setup.sh` and the plists use `current`                                  | Medium |          |
| UP4 | `brain update`: download, checksum, install, switch, migrate, restart, health check, roll back. Split before brief              | Large  | UP2, UP3 |
| UP5 | Settings: "Update ready", notes, Check now, Update with each step's state. Built from the mock in Mocks / Update                | Medium | UP4      |
| UP6 | `ops/start.sh` installs from the latest release                                                                                 | Small  | UP3, W4  |

Links: first run is [W](no-domain.md). The menu bar app rebuild joins UP4 after W10.
