# Track W: Reach the brain with no domain

**Intent:** a new owner gets the app on their devices with one Cloudflare account and nothing else. No domain, no Tailscale, no app to install. A domain stays an optional extra. Each device is paired once with a QR or a code. Spec: [no-domain-spec.md](../design/no-domain-spec.md). Intent: [system.md](../intent/system.md), [lock.md](../intent/lock.md).

**Done when:**

- With no `APP_HOST`, setup ends with the app on `brain.<account>.workers.dev`, and it installs, pairs and unlocks on a device from outside the house.
- The Worker reaches `brain serve` through a Workers VPC binding. The tunnel `brain` has no public name.
- `brain serve` still checks `SERVER_TOKEN` on every call from the Worker.
- With no VPC binding, the Worker still uses `MAC_ORIGIN`, so an owner with a domain is never broken mid-move.
- One setup script replaces `phone.sh` and `go-live.sh`. It asks for a domain only when the owner says they have one, and never asks for `MAC_HOST`. Each step is safe to run again. The owner runs the deploy part.
- With no device key, every `/api/*` route but pair and health answers 401. A pairing code works once and ends after 10 minutes.
- Setup ends with a pairing QR and code. Settings shows a new one under "Add a device", lists paired devices, and deletes one at once.
- A desktop browser pairs with the typed code.
- A Tauri menu bar app on macOS shows the same app in a popover, as a paired device, built on the owner's Mac.
- Voice (60 s of audio) works through the VPC path.
- The MCP door works with no domain, or the docs say plainly that it needs one.
- `docs/phone-setup.md` describes the one path.

| #   | Step                                                                                                                                        | Size   | Needs      |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---------- |
| W1  | Check Workers VPC on the owner's account with a test Worker, not the live one. Answer the spec's open questions                             | Small  | owner go H |
| W2  | Worker: `proxyToMac` uses the `HOME` VPC binding when it is bound, else `MAC_ORIGIN`. Tests for both                                        | Small  |            |
| W3  | `write-config.sh` and `wrangler.example.toml`: `workers_dev`, the custom domain only with `APP_HOST`, the VPC binding with `VPC_SERVICE_ID` | Small  |            |
| W7  | Worker: device keys. D1 table, `POST /api/pair`, code mint (relay token or a paired session), the 401 check, list and delete routes. Tests  | Medium |            |
| W8  | App: the pairing screen with a typed code, and clear data on "Pair this device first"                                                       | Medium | mock, W7   |
| W4  | One setup script from `phone.sh` and `go-live.sh`: VPC service, optional domain, pairing QR at the end. Rewrite `phone-setup.md`            | Medium | W1, W3, W7 |
| W5  | Settings: "Add a device" QR and code, and the list of paired devices with delete                                                            | Medium | mock, W7   |
| W6  | MCP door with no domain, as W1 found                                                                                                        | Small  | W1         |
| W9  | Menu bar app spec: popover size, shortcut, what SwiftBar shows today                                                                        | Small  | W8         |
| W10 | Tauri menu bar app for macOS, built by setup. Split after W9                                                                                | Large  | W9         |

Links: the door is [M](door.md). Moving the owner's own setup is owner task O. The W8 and W5 mocks go together.
