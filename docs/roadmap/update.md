# Track UP: Update from Settings

**Intent:** a new version reaches every owner with one tap, with no git and no Terminal. The check costs almost nothing. Spec: [update-spec.md](../design/update-spec.md). Intent: [settings.md](../intent/settings.md) aim 6.

**Done when:**

- The daily job makes one conditional request a day for the latest release, and none when there is no network. Nothing else calls out.
- Settings shows the version, "Update ready" with the notes when there is one, and "Check now".
- Update checks the tarball's checksum, installs it beside the old one, migrates, restarts, checks health, and redeploys the Worker and the app. A failure puts the old version back and says why.
- The launchd jobs keep working across an update, with no path change.
- An engine that is a git checkout is never updated. Settings says to use git.
- `ops/start.sh` installs from a release, so a zip and a clone work the same.

**Now:** the release script, the daily check, `brain update` and the Settings screen are on `staging`. Every line above except the last (`ops/start.sh`) is true in tests with fakes, but no real update has run. The owner gives feedback on the screen after the merge.

| #   | Step                                                                                                                                                                                                                                                             | Size  | Needs             |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ----------------- |
| UP6 | **Start from a release.** `ops/start.sh` installs from the latest release                                                                                                                                                                                        | Small | W4                |
| UP7 | **First real update.** Install one release on a machine with no brain, make the next release, and tap Update. Check the restart, the jobs, the notes and the app. Then break one on purpose                                                                      | Small | UP6, owner task R |
| UP8 | **Updated job files.** An update installs a launchd template that changed, and `brain doctor` lists `com.brain.update`. Today only `ops/setup.sh` installs them                                                                                                  | Small | none              |
| UP9 | **Only the notes that changed.** The commit after the notes change holds only the files that the migration changed. Today it also takes a note that the owner saved in an editor in those seconds, so a roll back takes that text out of the note (git keeps it) | Small | none              |

Links: first run is [W](no-domain.md). The menu bar app rebuild joins `brain update` after W10.
