# Track W: Reach the brain with no domain

**Intent:** a new owner gets the app on their devices with one Cloudflare account and nothing else. No domain, no Tailscale, no app to install. A domain stays an optional extra. Each device is paired once with a QR or a code. Spec: [no-domain-spec.md](../design/no-domain-spec.md). Intent: [system.md](../intent/system.md), [lock.md](../intent/lock.md).

**Done when:**

- With no `APP_HOST`, setup ends with the app on `brain.<account>.workers.dev`, and it installs, pairs and unlocks on a device from outside the house.
- The Worker reaches `brain serve` through a Workers VPC binding. The tunnel `brain` has no public name.
- `brain serve` still checks `SERVER_TOKEN` on every call from the Worker.
- With no VPC binding, the Worker still uses `MAC_ORIGIN`, so an owner with a domain is never broken mid-move.
- A new owner pastes one command, `ops/start.sh`. It installs what is missing, asks only for the notes folder, keeps the home server awake and opens the setup helper. No Cloudflare until the last step.
- The setup helper asks nothing about Cloudflare. "Link a device" is in the app on the home server, comes after the first intake, can be skipped, and is also in Settings on the home server. One Cloudflare sign-in, a domain only if the owner says they have one, never `MAC_HOST`. The owner's button press is the deploy. Each step is safe to run again.
- Before the first intake, the owner picks a model on the home server or Claude, and the app sets up that one. Settings changes it.
- `phone.sh` and `go-live.sh` are gone. `ops/start.sh --online` runs the same steps in Terminal.
- With no device key, every `/api/*` route but pair and health answers 401. A pairing code works once and expires after 10 minutes.
- Setup ends with a pairing QR and code. Settings shows a new one under "Add a device", lists paired devices, and deletes one at once.
- A desktop browser pairs with the typed code.
- A Tauri menu bar app on macOS shows the same app in a popover, as a paired device, built on the owner's Mac.
- Voice (60 s of audio) works through the VPC path.
- The MCP door works with no domain, or the docs say plainly that it needs one.
- `docs/phone-setup.md` describes the one path.

| #   | Step                                                                                                                                      | Size   | Needs         |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------------- |
| W1  | Check Workers VPC on the owner's account with a test Worker, not the live one. Answer the spec's open questions                           | Small  | owner go H    |
| W8a | **Link with a code** (D1). A typed code or a code from the camera app, then the name and the app password, and one error page             | Medium | W5a           |
| W8b | **Scan in the page** (D1). The camera reads the QR                                                                                        | Small  | W8a           |
| W8c | **A deleted device** (D1). It clears its notes and keeps its unsent adds                                                                  | Small  | W8a           |
| W8d | **The Home Screen tip** (D1), and the check on a real iPhone                                                                              | Small  | W8a           |
| W4  | `ops/start.sh`: install, the notes folder, keep awake, open the helper. `--online` runs part 3 of the spec. Rewrite `phone-setup.md`      | Medium | W1            |
| W12 | "Link an agent": find a local model server and write the helper config, or show the local MCP address and token for Claude. Mocks: S1, H1 | Medium | W4            |
| W11 | "Link a device": local-only `brain serve` routes for part 3, the app step after the first intake, and its Settings entry. Mocks: S1, G1   | Medium | W4            |
| W5a | **Worker: name and type of a device.** Rename, a type for the icon, a name that comes after the code, two answers for a bad code          | Medium | none          |
| W5b | **The code and QR part.** It makes a new code by itself when the time is up                                                               | Small  | none          |
| W5c | **Devices pages in Settings.** The list, "Add a device" and a page for each device, as in F1                                              | Medium | W5a, W5b, W8c |
| W6  | MCP door with no domain, as W1 found                                                                                                      | Small  | W1            |
| W9  | Menu bar app spec: popover size, shortcut, what SwiftBar shows today                                                                      | Small  | W8a           |
| W10 | Tauri menu bar app for macOS, built by setup. Split after W9                                                                              | Large  | W9            |

**The mocks** are the spec for the look and the texts. The rest is in [no-domain-spec.md](../design/no-domain-spec.md).

- F1, the Devices pages: "Approved/Devices" in Storybook, `app/src/mocks/devices.stories.tsx`. The owner approved it with small fixes on 2026-12-26. Spec: "The Devices pages".
- D1, a new device: "Approved/Devices", `app/src/mocks/pairing.stories.tsx`. The owner approved it on 2026-12-26. Spec: "The first pages on a new device".
- S1 with G1 and H1, the first setup: "Approved/Onboarding", `app/src/mocks/onboarding.stories.tsx`. The owner approved it on 2026-12-26, with one change: the field is "Brain URL".

**From the mocks** (G1, H1), to settle in the spec before the build: the app password must be asked before the Worker secrets are set. The spec does not say which part of the `workers.dev` name the owner picks. With an own domain, the door needs the owner's email and no step asks for it. The engine keeps one agent token, and a new one stops the old one. Check if Claude's desktop app takes a local address and a token. The first screen shows the brain's name to anyone with the address. ChatGPT, Gemini and Grok through the door are not proven (M4). Open owner choices: keep one agent token (agent pick) or one for each AI app; Settings gets "Take my brain offline" (agent pick) or not.

Links: the door is [M](door.md). Moving the owner's own setup is owner task O. The local model intake itself is R4; the Claude intake is [intake-mcp-spec.md](../design/intake-mcp-spec.md). The order of the first run (look, intake, then online) is in the spec.
