# Track W: Reach the brain with no domain

**Intent:** a new owner gets the app on their devices with one Cloudflare account and nothing else. No domain, no Tailscale, no app to install. A domain stays an optional extra. Each device is paired once with a QR or a code. Specs: [no-domain-spec.md](../design/no-domain-spec.md), [onboarding-spec.md](../design/onboarding-spec.md). Intent: [system.md](../intent/system.md), [lock.md](../intent/lock.md).

**Done when:**

- With no `APP_HOST`, setup ends with the app on `brain.<account>.workers.dev`, and it installs, pairs and unlocks on a device from outside the house.
- The Worker reaches `brain serve` through a Workers VPC binding. The tunnel `brain` has no public name.
- `brain serve` still checks `SERVER_TOKEN` on every call from the Worker.
- With no VPC binding, the Worker still uses `MAC_ORIGIN`, so an owner with a domain is never broken mid-move.
- A new owner pastes one command, `ops/start.sh`. It installs what is missing, asks only for the notes folder, keeps the home server awake and opens the setup helper. No Cloudflare until the last step.
- The setup helper asks nothing about Cloudflare. "Link a device" is in the app on the home server, comes after the first intake, can be skipped, and is also in Settings on the home server. One Cloudflare sign-in, a domain only if the owner says they have one, never `MAC_HOST`. The owner's button press is the deploy. Each step is safe to run again.
- Before the first intake, the owner picks a model on the home server, Claude or another AI app, or skips. Settings changes it. There is one agent token.
- `phone.sh` and `go-live.sh` are gone. `ops/start.sh --online` runs the same steps in Terminal.
- With no device key, every `/api/*` route but pair and health answers 401. A pairing code works once and expires after 10 minutes.
- Setup ends with a pairing QR and code. Settings shows a new one under "Add a device", lists paired devices, and deletes one at once. A desktop browser pairs with the typed code.
- A Tauri menu bar app on macOS shows the same app in a popover, as a paired device, built on the owner's Mac.
- Voice (60 s of audio) works through the VPC path.
- The MCP door works with no domain, or the docs say plainly that it needs one.
- `docs/phone-setup.md` describes the one path.

| #    | Step                                                                                                                                                                                                                                              | Size   | Needs      |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---------- |
| W1   | Check Workers VPC on the owner's account with a test Worker, not the live one. Answer the spec's open questions, first what one `wrangler` sign-in may do                                                                                         | Small  | owner go H |
| W12d | **Linked agent in Settings** (C1), with "Address and token"                                                                                                                                                                                       | Small  | none       |
| W13a | **The first setup** (S1). Welcome, the row of steps, Skip, go on, all set. It holds "Link an agent" first                                                                                                                                         | Medium | none       |
| W13b | **The first intake in the first setup** (S1)                                                                                                                                                                                                      | Medium | W13a, N6b5 |
| W11b | **Set up the connection.** The four parts of G1. Engine only                                                                                                                                                                                      | Medium | W1         |
| W11c | **Brain URL, password, online.** The four parts of G1. Engine and Worker                                                                                                                                                                          | Medium | W11b       |
| W11d | **Link a device** (G1). The pages from the sign-in to online, with each problem and "Finish later"                                                                                                                                                | Medium | W11c       |
| W11f | **The first device** (G1), the row in Settings (C1), and this part of the first setup (S1). `PairCode` then takes the Brain URL, not the page address                                                                                             | Small  | W11d, W13a |
| W4b  | **The same in Terminal.** `ops/start.sh --online`, a new `phone-setup.md`, and no more `phone.sh`                                                                                                                                                 | Medium | W11c       |
| W5c  | **Devices pages in Settings.** The list, "Add a device" with `PairCode`, and a page for each device, as in F1. `ops/phone.sh` runs before `PAIRING` is on. The row "Devices" hides when `GET /api/devices` answers 409 (the brain is not online). | Medium | none       |
| W6   | MCP door with no domain, as W1 found                                                                                                                                                                                                              | Small  | W1         |
| W9   | Menu bar app spec: popover size, shortcut, what SwiftBar shows today                                                                                                                                                                              | Small  | none       |
| W10  | Tauri menu bar app for macOS, built by setup. Split after W9                                                                                                                                                                                      | Large  | W9         |

**The mocks** are the spec for the look and the texts. The rest is in [no-domain-spec.md](../design/no-domain-spec.md).

- F1, the Devices pages: "Approved/Devices" in Storybook, `app/src/mocks/devices.stories.tsx`. The owner approved it with small fixes on 2026-12-26. Spec: "The Devices pages".
- D1, a new device: "Approved/Devices", `app/src/mocks/pairing.stories.tsx`. The owner approved it on 2026-12-26. Spec: "The first pages on a new device".
- S1 with G1 and H1, the first setup: "Approved/Onboarding", `app/src/mocks/onboarding.stories.tsx`. The owner approved it on 2026-12-26, with one change: the field is "Brain URL". Spec: [onboarding-spec.md](../design/onboarding-spec.md).
- C1, for W12d and the row of W11f: "Approved/Settings", `app/src/mocks/settings-page.stories.tsx`.

**Built:** the engine parts W11a (the sign-in), W12b (the linked agent) and W11e (the home server gets the devices and the codes from the Worker: `GET /api/devices`, `PATCH` and `DELETE /api/devices/<id>`, `POST /api/pair/code`), `ops/start.sh` (W4a), all the first pages of a new device (W8a to W8d) and the Link an agent pages at `/setup/agent` (W12c). The new Worker relay routes work after the next deploy. Any `/setup` address shows Link an agent until W13a. G1 has no text for the problem `accounts` (more than one Cloudflare account): W11d needs one. W12c added words that the mock does not hold, in `app/src/content/setup.ts`: the owner sees them in the app.

**Can start now,** with no Cloudflare check: W12d, W13a, W5c and W9. Then W13b. Only W11b, W6 and what comes after them wait for W1.

Links: the door and the page for another AI app (M5) are in [M](door.md). Moving the owner's own setup is owner task O. The local model intake itself is R4; the Claude intake is [intake-mcp-spec.md](../design/intake-mcp-spec.md). The order of the first run (look, intake, then online) is in the spec.
