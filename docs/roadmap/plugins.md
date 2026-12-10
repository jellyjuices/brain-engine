# Track Y: Plugins

**Intent:** a plugin is an optional tool with one standard shape, so anyone can add their own. The calendar feed and Hex are the first two. The owner turns each plugin on or off with a switch in the app's Settings, sets it up there and sees its state, in plain words, with no config file and no terminal step. Today [settings.md](../intent/settings.md) says Settings has no toggles, so the intent changes first (Y1).

**Done when:**

- The intent docs name the calendar and Hex as plugins, and [settings.md](../intent/settings.md) allows a switch and a setup for each plugin.
- "plugin" is in the owner word list in [intent/README.md](../intent/README.md) and AGENTS.md. Every screen, help text and doc about the calendar and Hex calls them plugins.
- One plugin interface, written up in `docs/design/plugins-spec.md`: a plugin declares its name, a one-line "what it does", its setup fields and its state check. The calendar and Hex are built on it, with no special case in the engine or the app.
- A custom plugin dropped into the plugin folder shows up in Settings with no change to engine or app code. A test adds a fake plugin and checks it.
- Settings lists each plugin with a switch and its state: on, off or not set up. A tap opens its setup: the calendar shows its feed link to copy, Hex shows the line to paste into Hex and the address to send to.
- A switch works with no edit in `~/.config/brain/` and no rerun of `ops/setup.sh`.
- `ops/setup.sh` and `brain doctor` read the same plugin state as Settings.
- With a plugin off, nothing about it shows on any other screen, and nothing looks broken.

**Limits:** owner words only. Plugin state lives in one place that the engine owns. No secret shows in the app except where the owner copies it on purpose. A plugin never writes to the brain except through `brain serve` routes. Easy setup holds: a new owner gets each plugin as an optional step.

**Now:** the calendar feed is `GET /api/cal.ics`, served outside through the Worker at `/cal/<token>` (`CAL_TOKEN`). Hex sends through `ops/scripts/hex-to-brain.sh`, set up only in `ops/setup.sh`. Settings shows statuses only.

| #   | Step                                                                                                                                               | Size                      | Needs                     |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- | ------------------------- |
| Y1  | Intent: the plugin change in `settings.md`, `system.md`, `voice.md`, and "plugin" in the word list                                                 | Small                     | none                      |
| Y2  | Spec: `docs/design/plugins-spec.md`, the plugin interface (manifest, setup fields, state check, where custom plugins live, what a plugin may call) | Medium                    | Y1                        |
| Y3  | `design-mock`: a Plugins part in Settings, each plugin's switch, state and setup sheet                                                             | Medium                    | Y1, owner checks the mock |
| Y4  | Engine: the plugin loader and `GET` and `PUT /api/plugins`, read by `setup.sh` and `brain doctor`. The calendar and Hex move onto it               | Large, split before brief | Y2                        |
| Y5  | App: build the Plugins part from the mock                                                                                                          | Medium                    | Y3, Y4                    |
| Y6  | Words: call the calendar and Hex plugins in setup, help text, `starter/` and the docs                                                              | Small                     | Y1                        |
