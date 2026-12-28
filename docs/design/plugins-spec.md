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
    { "key": "feed_url", "label": "Feed URL", "kind": "copy", "help": "Paste this link into your calendar app.", "value": "https://{APP_HOST}/cal/{CAL_TOKEN}.ics" }
  ],
  "config": [
    { "key": "APP_HOST", "file": "web.env" },
    { "key": "CAL_TOKEN", "file": "web.env", "min": 32, "starts": true }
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
| `config` | no | List of values the plugin reads from the config folder. |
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
| `value` | Optional. How the engine makes a `copy` value, or the first value of a `text` field. |
| `shell` | Optional. True when the `copy` value is a shell line, so each filled word is quoted when it needs it. |

A `copy` field is a value the engine makes and the owner copies. The calendar feed link and the Hex script line are `copy` fields.

In `value`, a word in braces is filled in. It is the key of a setup field, the key of a `config` item, or `engine` for the engine folder. When one of them is empty, there is no value.

A `secret` field is never sent to the app. It counts as filled in when a `config` item with the same `key` has a value. A `copy` field value is also a secret until the owner copies it.

## Config values

Each `config` item has a `key` and a `file`: `env` or `web.env`, both in the config folder. No other file can be read.

| Field | What it is |
| --- | --- |
| `min` | Optional. A shorter value counts as empty. |
| `starts` | Optional. When each `starts` value is there and the owner never used the switch, the plugin is on. |

This is how an owner who had the calendar or Hex before plugins keeps it. Once the owner uses the switch, `plugins.json` wins.

## State check

The state check is one function over the manifest, the switch and the setup values. It returns one of four states:

| State | When | Fix |
| --- | --- | --- |
| `on` | The plugin is on and set up. | None. |
| `off` | The plugin is off. | Turn it on in Settings. |
| `not set up` | The plugin is on, but a setup field is empty or a `copy` value cannot be made. | Fill in the setup field, or run `ops/setup.sh`. |
| `broken` | The plugin is on and set up but an address is wrong. | The check returns a fix line to show. |

`brain doctor` and `ops/setup.sh` read the same state.

## Where plugins live

Built-in plugins live in `engine/src/plugins/<name>/`.

Custom plugins live in `<brain>/.config/plugins/<name>/` or `$BRAIN_CONFIG/plugins/<name>/`. A custom plugin put into its folder shows up in Settings with no code change.

The state of every plugin (on or off, and setup values that are not secrets) lives in one file `<brain>/.config/plugins.json`. Only the engine writes this file.

Each secret stays in its file in `<brain>/.config/`, as today.

## What a plugin may call

A plugin may only call `brain serve` routes, with the agent token. It never writes a brain file by itself. It never reads `me/`, `sources/` or hidden folders.

## Routes

`GET /api/plugins` returns each plugin: name, title, does, state, and setup fields with values. Secrets are left out. An agent gets the state and no value at all. It is not an MCP tool.

`PUT /api/plugins` takes `{ name, on?, setup? }`. Only the owner can call it. It refuses a value for a `secret` or `copy` field.

`ops/setup.sh` and `brain doctor` read the same state as the app. `setup.sh` does it through `ops/scripts/plugin.mjs`, which runs the engine's own code: `state`, `value`, `on` and `off` for one plugin. A yes in `setup.sh` turns the same switch in `plugins.json`. It works with `brain serve` stopped.

## The calendar

Its manifest is the one at the top.

The engine serves the feed at `GET /api/cal.ics`. The Worker proxies it at `/cal/<token>.ics` with the `CAL_TOKEN`. The `feed_url` is the Worker address plus the token, for the owner to copy.

When the calendar is off, `GET /api/cal.ics` answers 404, and so does the Worker. The route is wrapped in `whenOn` in `routes/table.ts`. An owner with `CAL_TOKEN` and no `APP_HOST` keeps the feed: the switch is on, and the state is `not set up` because there is no link to copy.

`ops/setup.sh` asks "Turn on the calendar?" after the device setup. On a yes, it makes the token, saves it in `web.env`, sets the Worker secret with wrangler and turns the switch on. If wrangler fails, the calendar stays off and the next run sends the same token. It asks before it replaces a token that only the Worker knows. Under an AI helper it stops before it makes a token, and no wrangler call runs. The link shows only after a second yes.

## Hex

Its manifest:

```json
{
  "name": "hex",
  "title": "Hex voice input",
  "does": "Send voice notes from Hex to the brain.",
  "setup": [
    { "key": "script_line", "label": "Script line", "kind": "copy", "help": "Paste this into Hex as the output step.", "value": "BRAIN_URL={brain_url} bash {engine}/ops/scripts/hex-to-brain.sh", "shell": true },
    { "key": "brain_url", "label": "Brain address", "kind": "text", "help": "The address of your home server.", "value": "{BRAIN_URL}" }
  ],
  "config": [{ "key": "BRAIN_URL", "file": "env", "starts": true }],
  "state": "check",
  "version": 1
}
```

The `brain_url` is the address to send to, like `http://127.0.0.1:8787`. In a release install, `engine` is the `current` link, so the line still works after an update.

When Hex is off, the script sends nothing and a dictation that starts with "brain" pastes like any other. The script reads `plugins.json` on the device it runs on, so the switch on the home server does not reach a Hex on another device. To stop that one, take the line out of Hex.

## Open questions

1. Should `setup.sh` auto-detect the home server address for Hex? Yes, it saves one step for the owner.
2. Can a plugin add its own routes? No. Routes live in `routes/table.ts` for now. Plugins call existing routes.
3. Where does the engine store the agent token for plugin use? In `<brain>/.config/agent-token`, as today. No new secret location.
