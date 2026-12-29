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
- Everything but the calendar feed and the MCP door travels locked between a device and the home server, with keys exchanged through the pairing QR. The Worker and D1 never hold note text, and the Worker's token cannot ask for it.

| #    | Step                                                                                                                                                      | Size   | Needs      |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---------- |
| W1   | Check Workers VPC on the owner's account with a test Worker, not the live one. Answer the spec's open questions, first what one `wrangler` sign-in may do | Small  | owner go H |
| W11b | **Set up the connection.** The four parts of G1. Engine only                                                                                              | Medium | W1         |
| W11c | **Brain URL, password, online.** The four parts of G1. Engine and Worker                                                                                  | Medium | W11b       |
| W11d | **Link a device** (G1). The pages from the sign-in to online, with each problem and "Finish later"                                                        | Medium | W11c       |
| W11f | **The first device** (G1), the row in Settings (C1), and this part of the first setup (S1). `PairCode` then takes the Brain URL, not the page address     | Small  | W11d       |
| W4b  | **The same in Terminal.** `ops/start.sh --online`, a new `phone-setup.md`, and no more `phone.sh`                                                         | Medium | W11c       |
| W5d  | **A device that never got a name.** It stays "Linking…" in the list and cannot be opened or deleted. Let the owner delete it                              | Small  | none       |
| W6   | MCP door with no domain, as W1 found                                                                                                                      | Small  | W1         |
| W10  | Tauri menu bar app for macOS, built by setup. Its split into W10a to W10d is in the spec, "Desktop and menu bar". Needs the owner's picks (T) first       | Large  | none       |
| W14a | **Lock everything: the mock.** Longer typed code, second scan in the Home Screen app, link again. All of W14 is in the spec, "Steps"                      | Small  | none       |
| W14b | **The shared lock code** in `engine/shared/`: keys, proofs, lock and open                                                                                 | Small  | none       |
| W14c | **The home server:** its key pair, the link secret, the device keys and `/api/sealed`                                                                     | Medium | W14b       |
| W14d | **Link with keys:** the QR, the typed code and the exchange                                                                                               | Medium | W14a, W14c |
| W14e | **Every request** of the app travels locked                                                                                                               | Medium | W14d       |
| W14f | **The inbox** keeps only a locked blob                                                                                                                    | Medium | W14d       |
| W14g | **Shut the old way:** a small token for the Worker, no plain requests, a security review                                                                  | Medium | W14e, W14f |

**The mocks** are the spec for the look and the texts. The rest is in [no-domain-spec.md](../design/no-domain-spec.md).

- F1, the Devices pages: "Approved/Devices" in Storybook, `app/src/mocks/devices.stories.tsx`. The owner approved it with small fixes on 2026-12-26. Spec: "The Devices pages".
- D1, a new device: "Approved/Devices", `app/src/mocks/pairing.stories.tsx`. The owner approved it on 2026-12-26. Spec: "The first pages on a new device".
- S1 with G1 and H1, the first setup: "Approved/Onboarding", `app/src/mocks/onboarding.stories.tsx`. The owner approved it on 2026-12-26, with one change: the field is "Brain URL". Spec: [onboarding-spec.md](../design/onboarding-spec.md).
- C1, for W12d and the row of W11f: "Approved/Settings", `app/src/mocks/settings-page.stories.tsx`.

**Built:** the engine parts W11a, W12b and W11e, `ops/start.sh` (W4a), the first pages of a new device (W8a to W8d), Link an agent (W12c), Linked agent in Settings (W12d, at `server/agent`), the first setup at `/setup` with `GET` and `PUT /api/setup` (W13a), the Devices pages in Settings (W5c) and the menu bar app spec (W9). The new Worker relay routes work after the next deploy. The first setup runs the real intake (W13b). Its Link a device part waits for W11f. G1 has no text for the problem `accounts`: W11d needs one.

**Can start now,** with no Cloudflare check: W5d, W14a and W14b. The spec for W14 is [sealed-travel-spec.md](../design/sealed-travel-spec.md). Only W11b, W6 and what comes after them wait for W1.

Links: the door and the page for another AI app (M5) are in [M](door.md). Moving the owner's own setup is owner task O. The local model intake itself is R4; the Claude intake is [intake-mcp-spec.md](../design/intake-mcp-spec.md). The order of the first run (look, intake, then online) is in the spec.
