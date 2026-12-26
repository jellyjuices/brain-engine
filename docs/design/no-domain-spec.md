# Spec: Reach the brain with no domain

**Intent:** a new owner gets the app on their devices with one Cloudflare account and nothing else. No domain, no Tailscale, no app to install. A domain stays an optional extra. Track: [W](../roadmap/no-domain.md). Intent: [system.md](../intent/system.md).

## Today

- The Worker runs on `APP_HOST`, a name on the owner's own domain.
- It calls the home server at `MAC_HOST`, a second public name on that domain, through the tunnel `brain`. `brain serve` checks `SERVER_TOKEN` on each call.
- Setup is three scripts: `setup.sh`, `phone.sh` and `go-live.sh`. Both later ones ask for the two names.

Two problems. A new owner must buy a domain and move it to Cloudflare. And `MAC_HOST` is a public door to the home server, guarded only by the token.

## The new shape

```
your device ──HTTPS──▶ Worker at brain.<account>.workers.dev
                         │  password lock, D1 inbox, calendar feed (unchanged)
                         ▼
                       Workers VPC binding (private, inside Cloudflare)
                         ▼
                       tunnel "brain" (no public name) ──▶ brain serve on the home server
```

1. **App address.** With no `APP_HOST`, the Worker runs on its free `workers.dev` address. Cloudflare gives it HTTPS, so the PWA installs and the mic, service worker and push work. With `APP_HOST` set, the Worker also answers there, as today.
2. **Worker to home server.** The Worker calls the home server through a Workers VPC service bound as `HOME`. The service points at `brain serve` on the home server, through the tunnel. The tunnel has no public name, so nothing on the internet reaches the home server except through the Worker.
3. **The token stays.** The Worker still sends `SERVER_TOKEN`, and `brain serve` still checks it. Two locks, not one.
4. **Fallback.** While `HOME` is not bound, `proxyToMac` uses `MAC_ORIGIN` as today. So the Worker change lands before any owner moves.
5. **Relay.** `brain pull` reads `RELAY_URL`. It becomes the app address, `workers.dev` or `APP_HOST`.
6. **Lost tunnel.** The VPC call fails like a tunnel down today. The app says "Your home server is offline" and adds wait in the D1 inbox.

## First run: set it up, then put it online

The owner is not technical. Nobody puts an empty brain online. So the brain is set up and used on the home server first, and goes online last.

**Part 1, Terminal, once.** The owner pastes one command, `ops/start.sh`. It installs what is missing (Homebrew, Node, `cloudflared`), runs `npm install`, then `setup.sh` with only the notes folder question. It stops the home server from sleeping, starts `brain serve`, and opens the setup helper in the browser. No Cloudflare yet. The helper, voice and Hex are switches in Settings later.

**Part 2, the setup helper, then the first intake.** The helper is designed: [setup-helper-spec.md](brand/setup-helper-spec.md) and its mock. It asks the folder, the look and the name, then opens the app on this computer. There the owner does the first intake ([track N](../roadmap/intake-tracks.md)). The brain works here with no Cloudflare at all.

**The order in the app** (mock S1, "Mocks/Onboarding"): welcome, "Link an agent", "First intake", "Link a device", all set. The folder, the look and the name show only as done. Each part has the same three beats: a drawing with one title and one sentence, the action, then what is true now and the next step. The owner always sees where they are. Each part after the welcome has "Skip" and says where to find it later. An owner who comes back starts at the first part that is not finished.

**"Link an agent".** The app first asks who processes the brain and runs the intake ([me-and-intake.md](../intent/me-and-intake.md)):

- **A model on this computer.** The app looks for a model server on `127.0.0.1` (Ollama, LM Studio, llama.cpp ports), lists its models, and writes `BRAIN_HELPER_URL` and `BRAIN_HELPER_MODEL`. It says that what the model reads stays on this computer. The intake then runs in the app ([R4](../roadmap/remote.md)).
- **No model found.** This is information, not a fault. The app says that an AI agent such as Claude, ChatGPT, Gemini or Grok can process the brain, that what the agent reads goes to its company, and that it may not stay private. It says what a local model gives and what it needs, from the example setup ([local-models.md](local-models.md)). The choices are an AI agent, a local model, or "Skip".
- **The model does not answer.** The app says what happened and that nothing changed in the brain. The owner can check it again, use an AI agent, or skip.
- **Claude.** The app shows the address `http://127.0.0.1:<port>/mcp`, a "Copy" button for the agent token (shown once), and a short line on where to paste it in Claude's desktop app. Then a "Start my intake" line to paste into the chat. No door is needed: Claude runs on this computer. What Claude reads goes to Anthropic, and the app says so before the link and after it.
- **Another AI agent.** It runs outside this computer, so it needs the MCP door. The app says that the brain goes online first, and part 3 then gives the address and the token. This is not proven for each app yet ([door.md](../roadmap/door.md), M4).
- Settings on the home server has a row "Linked agent" with the name of the agent. It opens the same choice.

**Part 3, "Link a device".** A step in the app on the home server, after the first intake. It can be skipped, and it stays in Settings on the home server. It never shows on another device. On screen the word is "link", never "pair".

1. "Sign in to Cloudflare": `wrangler login` opens the browser. One sign-in. Never `cloudflared tunnel login`: it asks for a domain and fails with none.
2. Make the tunnel `brain` through the Cloudflare API with that sign-in, if it is missing. Run it from its token. No DNS route.
3. Make the VPC service `brain-home` on that tunnel, pointed at `brain serve`'s local port. Save its id as `VPC_SERVICE_ID` in `web.env`.
4. Make the D1 inbox, the tables and the Worker secrets, as `phone.sh` does today.
5. Ask for the `workers.dev` name and the app password. A link "I have my own domain" asks for `APP_HOST`. `MAC_HOST` is never asked again.
6. "Put my brain online". Build, deploy, write `RELAY_URL`, keep the tunnel running.
7. Show the pairing QR and code on screen (see "Pair a device").
8. "Link your AI agent to <name>": the MCP door address and a "Copy" button (see "The MCP door"). The first setup shows this step only when the owner picked an AI agent that is not on this computer.

When a step fails, the page says what happened, what is safe and what to do next, with "Try again" and "Finish later". "Finish later" keeps the finished steps, and "Go on" starts at the step that is left.

`brain serve` runs these steps through routes that answer only on `127.0.0.1` and are not MCP tools (`mcp: false`). The Worker refuses them, like the agent token. The owner's button press is the deploy. An agent never presses it or calls the route: the deploy rule in `AGENTS.md` still holds.

Until W11 is built, `ops/start.sh --online` runs part 3 in Terminal with the same steps. `phone.sh` and `go-live.sh` fold into it.

`write-config.sh` writes `workers_dev = true` always, the custom domain route only when `APP_HOST` is set, and the `[[vpc_services]]` binding when `VPC_SERVICE_ID` is set. Each step is safe to run again.

## Pair a device

A device must be paired once before it can unlock. The app password stays separate. So the Worker needs two things on every call: a device key, then the password session. A stranger with the address cannot reach the unlock screen, so they cannot guess at the password.

**The QR.** It holds the app address and a pairing code: `https://<app address>/pair#<code>`. The code is in the `#` part, so it never reaches a server log.

- A code works once and ends after 10 minutes. A photo of the QR is no use after the first scan.
- A screen that shows a code makes a new one at once when the time is up. It never shows an ended code (owner, 2026-12-26).
- The code is 8 letters and digits, shown under the QR, so a device with no camera can type it.

**Where a code comes from.**

- The setup script makes the first one at the end. It asks the Worker with `RELAY_TOKEN`, which only the home server holds.
- Settings, "Add a device", on any paired and unlocked device. It shows a QR and the typed code. See "The Devices pages" below.

**The trade.** The app posts the code to `POST /api/pair`. The Worker checks it, deletes it, and makes a device key. It stores only a hash of the key in D1, with a device name, the date and the last time it was seen.

**Where the key lives.** The Worker sets it as a cookie: `HttpOnly`, `Secure`, `SameSite=Strict`, one year, renewed on use. The app code never reads it, so a script on the page cannot steal it. Browsers, the installed PWA and a desktop webview all keep cookies.

**The check.** With no valid device key, every `/api/*` route answers 401 "Pair this device first". The exceptions are `/api/pair` and `/api/health`. The app then shows the pairing screen, not the unlock screen. `/relay/*` keeps `RELAY_TOKEN`. `/cal/*` keeps its own secret, because Google cannot pair.

**Remove a device.** Settings lists the paired devices by name and last seen. Delete marks the key revoked in D1, and its next call gets 401 at once. The device then clears its data, as when the password changes ([lock.md](../intent/lock.md) aim 5).

**iOS.** A Home Screen app keeps its own storage, apart from Safari. So the owner scans the QR in Safari, adds the page to the Home Screen, opens it, and types the code there. Or the app's pairing screen scans the QR itself with the camera. Pick: the typed code first, the in-app scan later. In Safari, the pairing page shows three pictures of "Add to Home Screen" before anything else.

**The home server.** The app that `brain serve` serves on the home server itself does not go through the Worker, so it needs no pairing.

### The Devices pages

The mock F1 is the spec for the look and the texts: "Approved/Devices" in Storybook, `app/src/mocks/devices.stories.tsx`. It is final, feedback applied 2026-12-26. "Mocks/Devices" holds D1, the first screen on a new device. D1 is not final.

**What the Worker does today** (`worker/src/pair.ts`): it makes a code, pairs, lists the devices and deletes one. No app code calls these routes, and the check is off (`PAIRING`) until W8.

**Step W5a, the Worker.**

- `PATCH /api/devices/<id>` takes `{ name }`, 1 to 60 letters. It needs a device key and a session, as the delete does. A device can rename each device.
- `devices` gets a column `type`: `phone`, `tablet`, `laptop` or `desktop`, for the icon. The new device sends it with the code. No type gives the laptop icon.
- `POST /api/pair` takes the code with no name, because D1 asks for the name after the code. The name stays empty until the new device sends it to the rename route. That one call needs the device key only, because the device has no session yet. An empty name means "linking", and the list says so.
- A wrong code and an ended code give two answers: `wrong` and `ended`. The Worker deletes ended codes when it makes a new one today. Keep each one for a day, so it can tell them apart.
- `ops/phone.sh` adds the column to a database that is there already, as `add_from_column` does. `worker/schema.sql` and a new file in `worker/migrations/` get it too.
- Done when: Worker tests cover a rename, a name that is empty or too long, a pair with no name and then a name, both code answers, and a rename with no device key (401).

**Step W5b, the code and QR part.** One part in `app/src/components/` draws the QR and the code. F1, D1 and "Link a device" use it.

- It asks `POST /api/pair/code` when it opens. It asks for a new code when `expires_in` ends, and when the page shows again after the time is up. It never shows an ended code.
- If no code comes, it shows the error with a button to try again. Offline, it shows the offline text and no code.
- The QR needs one small package in the root `package.json` (owner choice L). It draws an SVG on the device. The code never goes to another service.
- Done when: tests with a fake clock cover the renewal, a failed renewal, a page that was hidden past the end, and the QR content `https://<app address>/pair#<code>`.

**Step W5c, the pages in Settings.** `/settings/devices`, `/settings/devices/add` and `/settings/devices/<id>`. Until the Settings of C1 are built, a row "Devices" in the Settings of today opens the first one.

- The list comes from `GET /api/devices`. The app keeps no copy, so offline shows the offline page. "Adds that did not send" shows only for this device, from `useOutboxCount`. The Worker does not know the count of another device.
- "Add a device" asks for the list again every 3 seconds while it is open. A new row with no name is "linking". It is "linked" when the name comes.
- Delete another device: the Worker stops its key at once. That device clears its notes and its adds that did not send when it next opens. The page says so.
- Delete this device: it asks first, and names the count of adds that did not send. "Send now" calls `flush()`. After the yes, it calls `DELETE`, then clears the notes (`resetVault`), the queue and the drafts, and shows the "deleted" page of D1. If `DELETE` fails, it clears nothing.
- The Worker holds the list, not the home server. The mock says "Your home server did not answer" for a list that did not load and a delete that did not work. Write "Your devices did not load. Try again." and "The delete did not work. <name> is still linked." in their place.
- With `PAIRING` off, or on the home server itself, there is no device to list. The row "Devices" does not show. W11 gives the home server its own entry.
- Words go to a new `app/src/content/devices.ts`.
- Done when: tests cover the list with this device first, a rename, a delete of each kind, a delete that fails, adds that did not send, offline, and a new device from "linking" to "linked". The owner links a real phone with the QR and deletes it. Then delete the F1 mock, but keep each file that D1 or C1 imports.

## Desktop and menu bar

**Desktop.** Any computer opens the app address in a browser and pairs with the typed code or the QR link. Chrome and Edge can install it as an app. Safari on macOS can add it to the Dock. Each of these is a paired device like a phone.

**Menu bar.** The intent asks for a menu bar popover on macOS ([system.md](../intent/system.md) aim 3). Today SwiftBar does this, and only on the home server, because it reads the brain folder.

- A small Tauri app gives a menu bar popover on any Mac, home server or not. It shows the same web app from the app address in its webview. It is one more paired device, with its cookie kept by the webview.
- It holds no app code of its own beyond the tray icon, the popover window and a global shortcut. So there is still one app to build and test.
- Setup builds it on the owner's own Mac from this repo. A local build needs no Apple signing fee. It does need the Rust tools.
- SwiftBar stays until the Tauri app does all it does.
- Windows and Linux trays can come later from the same Tauri app.

The menu bar app gets its own short spec before it is built: the popover size, the shortcut, and what SwiftBar shows that the app must too.

## The MCP door

The owner's own AI app adds to the brain and runs intake through `/mcp` in `brain serve` ([track M](../roadmap/door.md)). `brain serve` checks the agent token and a rate limit of 120 calls a minute on every call. Settings makes or revokes the token, and a revoked token stops at once.

- **With a domain:** the host `brain-mcp.<domain>` on the same tunnel. The tunnel sends only `/mcp` there, and every other path gets 404 at the edge. A Cloudflare Access app guards the host with one rule: only the owner's email. Managed OAuth is on. An Access service token is the fallback for an app that fails the OAuth step.
- **With no domain:** as W1 finds. Pick: Access on the `workers.dev` address if it works. If not, the Worker passes `/mcp` through the VPC binding, behind the agent token only.
- The agent token shows on screen once, in step 8 above.

## Moving an existing owner

1. Run the new setup. It adds the VPC service and the binding, and keeps `APP_HOST`.
2. Deploy. The Worker now uses `HOME` and asks each device to pair.
3. Pair each device with the code from setup. Check the app and voice from outside the house.
4. Delete the `MAC_HOST` DNS record and its tunnel ingress line. The home server has no public name after this.

Steps 2 and 4 change the live Cloudflare setup. The owner runs them or says go.

## Open questions, answered by the W1 check

1. Can the tunnel be made and run from a token with only the `wrangler` sign-in? Does the owner's current tunnel `brain` (local config) work with a VPC service, or must it move to a token too?
2. Does a voice upload (60 s of audio) fit the VPC request limits and the 60 s wait?
3. Can Cloudflare Access guard a `workers.dev` address, with Managed OAuth, for the MCP door ([door.md](../roadmap/door.md))? If not, the door without a domain is `/mcp` on the Worker, behind the agent token only.
4. What makes the QR in the terminal and in the app? Pick: one small QR package in the root `package.json`, used by both.
5. Does a `SameSite=Strict` cookie reach the Worker from the Tauri webview on macOS? If not, the menu bar app sends the key as a header.
6. Does a cookie set in Safari reach the Home Screen app on iOS today? If yes, the scan alone pairs and the typed code is only for desktops.

## Not in this spec

- A native phone app (Tauri, Capacitor). The PWA covers the need.
- Tailscale. An owner may use it, but setup never needs it.
- Workers VPC is in open beta and free today. If its price or shape changes, `MAC_ORIGIN` still works with a domain.

Sources: [Workers VPC](https://developers.cloudflare.com/workers-vpc/get-started/), [beta post](https://blog.cloudflare.com/workers-vpc-open-beta/).
