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
    {
      "key": "feed_url",
      "label": "Feed URL",
      "kind": "copy",
      "help": "Paste this link into your calendar app."
    }
  ],
  "state": "check",
  "version": 1
}
```

| Field     | Required | What it is                                                                                                                                                           |
| --------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`    | yes      | Kebab-case id. Matches the folder name.                                                                                                                              |
| `title`   | yes      | Owner words. Shows in Settings.                                                                                                                                      |
| `does`    | yes      | One line. Owner words.                                                                                                                                               |
| `setup`   | yes      | List of setup fields the plugin needs.                                                                                                                               |
| `state`   | yes      | `check` runs the state check. `planned` is not ready: its state is `planned`, it refuses `on`, and `brain doctor` leaves it out.                                     |
| `version` | yes      | Schema version. Bump when the manifest shape changes.                                                                                                                |
| `icon`    | no       | Name of an SVG file in the plugin's folder, one colour, at most 10 kB. `GET /api/plugins` gives its text. A path, a link, a larger file or other text gives no icon. |
| `reads`   | no       | What the plugin reads. Owner words.                                                                                                                                  |
| `changes` | no       | What the plugin changes. Owner words.                                                                                                                                |
| `needs`   | no       | What the owner needs before the setup. Owner words.                                                                                                                  |
| `connect` | no       | How the owner connects, such as a sign-in on the site of the tool. The row "How you connect". Owner words.                                                           |
| `now`     | no       | What is true after the owner connects. Owner words.                                                                                                                  |
| `stops`   | no       | What stops and what stays after a disconnect. Owner words.                                                                                                           |
| `safe`    | no       | What is safe while the plugin needs a fix. Owner words.                                                                                                              |

## Setup fields

Each setup field has a `key`, `label`, `kind` and `help`.

| Field     | What it is                                                                         |
| --------- | ---------------------------------------------------------------------------------- |
| `key`     | The field name in the setup object.                                                |
| `label`   | Owner words for the label in Settings.                                             |
| `kind`    | `text`, `secret`, `copy`, `choice` or `oauth`.                                     |
| `help`    | Owner words for the help text.                                                     |
| `to`      | Optional, for a `copy` field: where the owner pastes the value.                    |
| `caution` | Optional, for a `copy` field: hides the value on screen and says why. Owner words. |
| `server`  | Optional, for an `oauth` field: the address of the MCP server of the tool.         |
| `start`   | Optional, for a `text` field: the value `GET` sends until the owner saves one.     |
| `line`    | Optional, for a `copy` field: the value to copy, with `{slots}` (see below).       |

In the answer of `GET /api/plugins`, a `copy` field whose value cannot be made yet has `"unavailable": true`.

A `copy` field is a value the engine makes and the owner copies. The calendar feed link and the Hex script line are `copy` fields.

The engine makes a copy value from the field's `line` (step Y5g). Each `{key}` slot takes the saved value of the text field `key`, `{engine}` the engine folder and `{folder}` the plugin's own folder. A slot with no value makes the field `unavailable`. A secret never fills a slot. Hex uses `BRAIN_URL={brain_url} bash {engine}/ops/scripts/hex-to-brain.sh`. Only the calendar feed link is made in code, because it reads `web.env`.

A `secret` field is never sent to the app. A `copy` field value is also a secret until the owner copies it.

An `oauth` field is a sign-in with OAuth 2 to the MCP server of a tool (step X12). Figma, Slack and Google use it.

- The address is `<NAME>_MCP_URL` in `<brain>/.config/outside.env`, else the field's `server`. With neither (Google today), the field has `"unavailable": true` and Connect is off.
- "Connect <title>" on the home server sends `POST /api/plugins/connect/<name>` (owner, home server only). The engine finds the sign-in server (RFC 9728, then RFC 8414 or OpenID metadata), registers Brain as a client when the server has a registration endpoint, and answers `{ url }`. The app opens that address.
- The sign-in uses PKCE (S256), a random `state` and the `resource` of the MCP server. It comes back to `http://<home server address>/oauth/callback`, which only answers a request straight to loopback. A `state` lives 10 minutes in the memory of `brain serve`.
- A server with no registration reads `<NAME>_CLIENT_ID` and `<NAME>_CLIENT_SECRET` from `outside.env`. `ops/setup.sh` asks for the Slack pair.
- The tokens live in `<brain>/.config/plugin-<name>-<key>` as JSON, mode 600. `GET /api/plugins` says only `saved`. The helper refreshes the access token a minute before it runs out.
- `PUT` with `on: true` or a setup value for the field is refused (400). Disconnect deletes the token file.

## State check

The state check is a pure function over the plugin setup values and one `Runner`. It returns one of four states:

| State        | When                                                | Fix                                   |
| ------------ | --------------------------------------------------- | ------------------------------------- |
| `on`         | The plugin is on and set up.                        | None.                                 |
| `off`        | The plugin is off.                                  | Turn it on in Settings.               |
| `not set up` | The plugin is on but not set up.                    | Fill in the setup fields.             |
| `broken`     | The plugin is on and set up but something is wrong. | The check returns a fix line to show. |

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
    {
      "key": "feed_url",
      "label": "Feed URL",
      "kind": "copy",
      "help": "Paste this link into your calendar app."
    }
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
    {
      "key": "script_line",
      "label": "Script line",
      "kind": "copy",
      "help": "Paste this into Hex as the output step."
    },
    {
      "key": "brain_url",
      "label": "Brain address",
      "kind": "text",
      "help": "The address of your home server."
    }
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

## The plugin pages

The mock A1 is the spec for the look and the texts: "Approved/Plugins" in Storybook, `app/src/mocks/plugins.stories.tsx`. The owner approved it with small fixes on 2026-12-26. Steps: Y5a to Y5d in [track Y](../roadmap/plugins.md).

### What the manifest says (step Y5a, engine only)

- New fields: `icon`, `reads`, `changes`, `needs`, `now`, `stops` and `safe` for a plugin, `to` and `caution` for a copy field. `now` is what is true after the owner connects. `stops` is what stops and what stays after a disconnect. `safe` is what is safe while the plugin needs a fix. `caution` hides the value and says why.
- None is required, so a custom plugin of today still loads. The page leaves out a part that has no text.
- `icon` names an SVG file in the plugin's folder, in one colour. `GET /api/plugins` gives its text, up to 10 kB. The app draws it as a mask, so no script in it can run. With no icon, the card shows the puzzle piece.
- The words of the calendar and Hex go from `plugins-data.ts` of the mock into their two manifests. Google, Slack and Figma get a manifest with `"state": "planned"` and no setup. X12 changes that state when their sign-in works.
- The fix line "Turn it on in Settings." becomes "Connect it in Settings." `brain doctor` and `ops/setup.sh` read the same text.
- `GET /api/plugins` says for a copy field when its value cannot be made. The calendar has no feed link until `APP_HOST` and `CAL_TOKEN` are set. Then its Connect is off, and "What you need" says that a linked device comes first. The mock does not show this state.
- Done when: tests cover a manifest with each new field, one with none, an icon that is too large or not in the folder, a planned plugin that refuses `on` (400), and the calendar with no `APP_HOST`.

### Keys and a changed line (step Y5b, engine only)

- The owner types a key in the setup page, as the mock shows. `PUT /api/plugins` refuses a `secret` field today. Save it in its own file `<brain>/.config/plugin-<name>-<key>`, mode 600. `GET` only says that it is saved, never the value. The agent token gets 403.
- The Hex line holds the home server address. When the address changes, the line in Hex is old. The engine keeps a hash of the last copied value in `plugins.json`. When the value is different, the state is `broken`, with a fix line to copy it again. The app sends `{ name, copied: <key> }` after a copy.
- A plugin with a line copied before this step has no hash. It stays connected.
- Done when: tests cover a key that is saved, changed and never in an answer or the log, and an address change before and after a new copy.

### Hex stops when it is off (step Y5c)

- `hex-to-brain.sh` never reads the plugin state, so it sends after a disconnect. Make it read `plugins.json`. When Hex is off, it prints the words back, as it does for words that do not start with "brain", and sends nothing. The queue stays for the next connect.
- With no state saved for Hex, it sends as today, so an older setup does not break.
- Done when: tests cover on, off, no state, and a queue that waits while Hex is off.

### The pages in the app (step Y5d)

- `/settings/plugins`, `/settings/plugins/<name>` and `/settings/plugins/<name>/setup`. Until the Settings of C1 are built, a row "Plugins" in the Settings of today opens the first one.
- Read with `GET /api/plugins` and write with `PUT /api/plugins`. The app keeps no copy and queues nothing, because a plugin runs on the home server. Offline shows the offline page of the mock, with `OfflineIllustration` and "Try again" (`copy.common.tryAgain`).
- The words for a state are in `copy.plugins.states`. `not set up` shows as "Needs a fix".
- "Connect" on the last step sends `on: true`. A setup that is not finished stays only while the app is open.
- A copy value stays off the screen when the field has a `caution`. Copy puts it on the clipboard. The app never keeps it.
- `PluginCard` and `PluginIcon` are real parts today. `PluginIcon` takes the SVG as a mask. The other parts of the mock go to `app/src/screens/settings/plugins/`, and the words to `app/src/content/plugins.ts`.
- Done when: tests cover connect and disconnect of each plugin, a bad address and its fix, an old line, a key that shows only as saved, a custom plugin with no icon, a planned one, and offline. Then delete the A1 mock, but keep each file that C1 imports.
