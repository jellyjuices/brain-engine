# Track Y: Plugins

**Intent:** a plugin is an optional tool with one standard shape, so anyone can add their own. The calendar feed and Hex are the first two. The owner connects each plugin from its card in the app's Settings, sets it up there and sees its state, in plain words, with no config file and no terminal step.

**Done when:**

- The intent docs name the calendar and Hex as plugins, and [settings.md](../intent/settings.md) has a card and a setup for each plugin.
- "plugin" is in the owner word list in [intent/README.md](../intent/README.md) and AGENTS.md. Every screen, help text and doc about the calendar and Hex calls them plugins.
- One plugin interface, written up in `docs/design/plugins-spec.md`: a plugin declares its name, a one-line "what it does", its setup fields and its state check. The calendar and Hex are built on it, with no special case in the engine or the app.
- A custom plugin put into the plugin folder shows up in Settings with no change to engine or app code. A test adds a fake plugin and checks it.
- Settings shows each plugin as a card with its icon, to connect, not as a row with a switch (owner, 2026-12-25). A card says if the plugin is connected. A tap opens its setup: the calendar shows its feed link to copy, Hex shows the line to paste into Hex and the address to send to.
- Connect and disconnect work with no edit in `<brain>/.config/` and no rerun of `ops/setup.sh`.
- `ops/setup.sh` and `brain doctor` read the same plugin state as Settings.
- With a plugin off, nothing about it shows on any other screen, and nothing looks broken.

**Limits:** owner words only. Plugin state lives in one place that the engine owns. No secret shows in the app except where the owner copies it on purpose. A plugin never writes to the brain except through `brain serve` routes. Easy setup holds: a new owner gets each plugin as an optional step.

**Now:** the intent and the words call the calendar and Hex plugins. The calendar feed is `GET /api/cal.ics`, served outside through the Worker at `/cal/<token>` (`CAL_TOKEN`). Hex sends through `ops/scripts/hex-to-brain.sh`, set up only in `ops/setup.sh`. `ops/setup.sh` asks "Turn on the calendar?" and makes the token. The loader, the state check, `brain doctor` and `GET` and `PUT /api/plugins` are built. Each manifest holds its icon and its texts, and Hex sends nothing while it is off on the home server. Settings shows each plugin as a card, with a page and a setup for each (Y5d). The plugin interface is written up in [plugins-spec.md](../design/plugins-spec.md) (Y2, done 2026-12-10). A key saves from the app into `<brain>/.config/plugin-<name>-<key>`, and `plugins.json` keeps a hash of each copied line, so a changed line reads as old (Y5b).

| #   | Step                                                                                                                                                             | Size  | Needs |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ----- |
| Y5f | **A start value for the Hex address.** The mock shows `http://127.0.0.1:8787` in the field, and the engine sends none                                            | Small | none  |
| Y5g | **Copy values for a custom plugin.** The engine makes a copy value only for the calendar and Hex, so a custom plugin with a `copy` field cannot finish its setup | Small | none  |
| Y5h | **How you connect.** The A1 mock shows a row "How you connect" for Google, Slack and Figma. The manifest has no field for it                                     | Small | X12   |

**The mock A1:** the owner approved it with small fixes on 2026-12-26. "Approved/Plugins" in Storybook, `app/src/mocks/plugins.stories.tsx`. Spec: [plugins-spec.md](../design/plugins-spec.md), "The plugin pages". A setup field of kind `choice` has no list of options. No plugin uses it yet.
