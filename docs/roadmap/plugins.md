# Track Y: Plugins

**Intent:** a plugin is an optional tool with one standard shape, so anyone can add their own. The calendar feed and Hex are the first two. The owner turns each plugin on or off with a switch in the app's Settings, sets it up there and sees its state, in plain words, with no config file and no terminal step. Today [settings.md](../intent/settings.md) says Settings has no toggles, so the intent changes first (Y1).

**Done when:**

- The intent docs name the calendar and Hex as plugins, and [settings.md](../intent/settings.md) allows a switch and a setup for each plugin.
- "plugin" is in the owner word list in [intent/README.md](../intent/README.md) and AGENTS.md. Every screen, help text and doc about the calendar and Hex calls them plugins.
- One plugin interface, written up in `docs/design/plugins-spec.md`: a plugin declares its name, a one-line "what it does", its setup fields and its state check. The calendar and Hex are built on it, with no special case in the engine or the app.
- A custom plugin put into the plugin folder shows up in Settings with no change to engine or app code. A test adds a fake plugin and checks it.
- Settings shows each plugin as a card with its icon, to connect, not as a row with a switch (owner, 2026-12-25). A card says if the plugin is connected. A tap opens its setup: the calendar shows its feed link to copy, Hex shows the line to paste into Hex and the address to send to.
- Connect and disconnect work with no edit in `<brain>/.config/` and no rerun of `ops/setup.sh`.
- `ops/setup.sh` and `brain doctor` read the same plugin state as Settings.
- With a plugin off, nothing about it shows on any other screen, and nothing looks broken.

**Limits:** owner words only. Plugin state lives in one place that the engine owns. No secret shows in the app except where the owner copies it on purpose. A plugin never writes to the brain except through `brain serve` routes. Easy setup holds: a new owner gets each plugin as an optional step.

**Now:** the intent and the words call the calendar and Hex plugins. The calendar feed is `GET /api/cal.ics`, served outside through the Worker at `/cal/<token>` (`CAL_TOKEN`). Hex sends through `ops/scripts/hex-to-brain.sh`, set up only in `ops/setup.sh`. `ops/setup.sh` asks "Turn on the calendar?" and makes the token. The loader, the state check, `brain doctor` and `GET` and `PUT /api/plugins` are built. Settings shows statuses only. The plugin interface is written up in [plugins-spec.md](../design/plugins-spec.md) (Y2, done 2026-12-10).

| #   | Step                                                                                   | Size   | Needs                 |
| --- | -------------------------------------------------------------------------------------- | ------ | --------------------- |
| Y3  | `design-mock`: a Plugins part in Settings, each plugin's switch, state and setup sheet | Medium | owner checks the mock |
| Y5  | App: build the Plugins part from the mock                                              | Medium | Y3                    |

**For the Y5 brief** (the mock A1 differs from the engine): `PUT /api/plugins` refuses `secret` fields, so a key cannot be set in the app. The manifest has no mark for a copy field to hide, such as the feed link. `choice` fields have no list of options. The calendar shows "on" with no feed link. The switch sits beside the row, so it needs a real part. X12 needs a place beside the switches. Open owner choice: a plugin's key goes in its setup sheet, hidden (agent pick), or in a file on the home server.
