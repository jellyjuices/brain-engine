# Plugins spec

A plugin is an optional tool with one standard shape. Anyone can add their own. The calendar feed and Hex are the first two. See [docs/roadmap/plugins.md](../roadmap/plugins.md).

## Manifest

Each plugin has a `plugin.json` file in its folder. The engine reads it to know the plugin exists.

```json
{
  "name": "calendar",
  "title": "Calendar feed",
  "does": "Send dated items as an iCalendar feed.",
  "setup": [
    { "key": "feed_url", "label": "Feed URL", "kind": "copy", "help": "Paste this link into your calendar app." }
  ],
  "state": "check",
  "version": 1
}
```

| Field | Required | What it is |
| --- | --- | --- |
| `name` | yes | Kebab-case id. Matches the folder name. |
| `title` | yes | Owner words. Shows in Settings. |
| `does` | yes | One line. Owner words. |
| `setup` | yes | List of setup fields the plugin needs. |
| `state` | yes | How the state check runs. |
| `version` | yes | Schema version. Bump when the manifest shape changes. |

## Setup fields

Each setup field has a `key`, `label`, `kind` and `help`.

| Field | What it is |
| --- | --- |
| `key` | The field name in the setup object. |
| `label` | Owner words for the label in Settings. |
| `kind` | `text`, `secret`, `copy` or `choice`. |
| `help` | Owner words for the help text. |

A `copy` field is a value the engine makes and the owner copies. The calendar feed link and the Hex script line are `copy` fields.

A `secret` field is never sent to the app. A `copy` field value is also a secret until the owner copies it.

## State check

The state check is a pure function over the plugin setup values and one `Runner`. It returns one of four states:

| State | When | Fix |
| --- | --- | --- |
| `on` | The plugin is on and set up. | None. |
| `off` | The plugin is off. | Turn it on in Settings. |
| `not set up` | The plugin is on but not set up. | Fill in the setup fields. |
| `broken` | The plugin is on and set up but something is wrong. | The check returns a fix line to show. |

The `Runner` has `run(cmd, args)` and `health(url)`. Tests fake it. `brain doctor` and `ops/setup.sh` read the same state.

## Where plugins live

Built-in plugins live in `engine/src/plugins/<name>/`.

Custom plugins live in `<brain>/.config/plugins/<name>/` or `$BRAIN_CONFIG/plugins/<name>/`. A custom plugin put into its folder shows up in Settings with no code change.

The state of every plugin (on or off, and setup values that are not secrets) lives in one file `<brain>/.config/plugins.json`. The engine writes this file only.

Each secret lives in its own file in `<brain>/.config/`, as today.

## What a plugin may call

A plugin may only call `brain serve` routes, with the agent token. It never writes a brain file by itself. It never reads `me/`, `sources/` or hidden folders.

## Routes

`GET /api/plugins` returns each plugin: name, title, does, state, and setup fields with values. Secrets are left out.

`PUT /api/plugins` takes `{ name, on?, setup? }`. Only the owner can call it.

`ops/setup.sh` and `brain doctor` read the same state as the app.

## The calendar

Its manifest:

```json
{
  "name": "calendar",
  "title": "Calendar feed",
  "does": "Send dated items as an iCalendar feed.",
  "setup": [
    { "key": "feed_url", "label": "Feed URL", "kind": "copy", "help": "Paste this link into your calendar app." }
  ],
  "state": "check",
  "version": 1
}
```

The engine serves the feed at `GET /api/cal.ics`. The Worker proxies it at `/cal/<token>.ics` with the `CAL_TOKEN`. The `feed_url` is the Worker address plus the token, for the owner to copy.

## Hex

Its manifest:

```json
{
  "name": "hex",
  "title": "Hex voice input",
  "does": "Send voice notes from Hex to the brain.",
  "setup": [
    { "key": "script_line", "label": "Script line", "kind": "copy", "help": "Paste this into Hex as the output step." },
    { "key": "brain_url", "label": "Brain address", "kind": "text", "help": "The address of your home server." }
  ],
  "state": "check",
  "version": 1
}
```

The `script_line` is `BRAIN_URL=<url> bash <path>/ops/scripts/hex-to-brain.sh`. The `brain_url` is the address to send to, like `http://127.0.0.1:8787`.

## Open questions

1. Should `setup.sh` auto-detect the home server address for Hex? Yes, it saves one step for the owner.
2. Can a plugin add its own routes? No. Routes live in `routes/table.ts` for now. Plugins call existing routes.
3. Where does the engine store the agent token for plugin use? In `<brain>/.config/agent-token`, as today. No new secret location.

## Open points from the mock A1

The mock `Mocks/Plugins` A1 shows each plugin as a card to connect, with its own page. The owner has not approved it yet. The build (Y5) needs these, and the engine does not have them:

1. **Icon.** `"icon": "icon.svg"`, not required: a file in the plugin's folder, in one colour. The app draws it as a mask, so it takes the colour of the card and no script in it can run. No icon: the app shows a puzzle piece. A logo of another company keeps its shape.
2. **Words for the page.** One line each for `reads`, `changes`, `needs`, `now` (what is true after the owner connects) and `stops` (what stops and what stays after the owner disconnects). `safe`, not required, says what is safe while the plugin needs a fix.
3. **Copy fields.** `to` names the place the owner pastes the value, such as "Hex". `caution` marks a value to hide, and says why, such as the feed link.
4. **State words.** `on` shows as "Connected", `off` as an available card, and `broken` as "Needs a fix". `not set up` shows as "Needs a fix" too. The fix line "Turn it on in Settings." becomes "Connect it in Settings."
5. **A changed address.** The Hex line holds the address. When the address changes, the line in Hex is old. The app shows "Needs a fix" until the owner copies the new line. The engine must keep that state.
6. **Keys.** `PUT /api/plugins` refuses a `secret` field, so the app cannot save a key yet.
7. **Calendar with no feed link.** The calendar needs `APP_HOST`, from Link a device. With none, its page must say so and open Link a device in place of Connect. The mock names it only under "What you need".
8. **Hex when it is off.** `hex-to-brain.sh` does not read the plugin state, so it still sends after a disconnect.
9. **Sign-in plugins (X12).** Google, Slack and Figma show as "Not ready yet", with no Connect button. Their page gets "Connect <name>", which opens the sign-in of that company, when X12 is built. The manifest then needs a setup kind for a sign-in.
