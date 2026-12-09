# Track Y: Plugins

**Intent:** the calendar feed and Hex are plugins. The owner turns each one on, sets it up and sees its state in the app's Settings, in plain words, with no config file and no terminal step. Today [settings.md](../intent/settings.md) says Settings has no toggles, so the intent changes first (Y1).

**Done when:**

- The intent docs name the calendar and Hex as plugins, and [settings.md](../intent/settings.md) allows a plugin to be turned on and set up from Settings.
- The owner word list in [intent/README.md](../intent/README.md) and AGENTS.md has the word the owner picks for a plugin. Every screen, help text and doc about the calendar and Hex uses it.
- Settings lists each plugin as on, off or not set up. A tap opens its setup: the calendar shows its feed link to copy, Hex shows the line to paste into Hex and the address to send to.
- Turning a plugin on or off from Settings works with no edit in `~/.config/brain/` and no rerun of `ops/setup.sh`.
- `ops/setup.sh` and `brain doctor` read the same plugin state as Settings.
- With a plugin off, nothing about it shows on any other screen, and nothing looks broken.

**Limits:** owner words only. Plugin state lives in one place that the engine owns. No secret shows in the app except where the owner copies it on purpose. Easy setup holds: a new owner gets each plugin as an optional step.

**Now:** the calendar feed is `GET /api/cal.ics`, served outside through the Worker at `/cal/<token>` (`CAL_TOKEN`). Hex sends through `ops/scripts/hex-to-brain.sh`, set up only in `ops/setup.sh`. Settings shows statuses only.

| #   | Step                                                                                                                                         | Size   | Needs                     |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------------------------- |
| Y1  | Intent: draft the plugin change in `settings.md`, `system.md`, `voice.md` and the word list                                                  | Small  | owner choice Q            |
| Y2  | `design-mock`: a Plugins part in Settings, each plugin's state and its setup sheet                                                           | Medium | Y1, owner checks the mock |
| Y3  | Engine: plugin state the engine owns, with `GET` and `PUT /api/plugins`, read by `setup.sh` and `brain doctor`. Spec in `docs/design/` first | Medium | Y1                        |
| Y4  | App: build the Plugins part from the mock                                                                                                    | Medium | Y2, Y3                    |
| Y5  | Words: rename the calendar and Hex in setup, help text, `starter/` and the docs to match Y1                                                  | Small  | Y1                        |
