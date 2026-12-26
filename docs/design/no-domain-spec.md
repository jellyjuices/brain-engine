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

- A code works once and expires after 10 minutes. A photo of the QR is no use after the first scan.
- A screen that shows a code makes a new one at once when the time is up. It never shows an expired code (owner, 2026-12-26).
- The code is 8 letters and digits, shown under the QR, so a device with no camera can type it.

**Where a code comes from.**

- The setup script makes the first one at the end. It asks the Worker with `RELAY_TOKEN`, which only the home server holds.
- Settings, "Add a device", on any paired and unlocked device. It shows a QR and the typed code. See "The Devices pages" below.

**The trade.** The app posts the code to `POST /api/pair`. The Worker checks it, deletes it, and makes a device key. It stores only a hash of the key in D1, with the device type, the date and the last time it was seen. The name comes after the code.

**Where the key lives.** The Worker sets it as a cookie: `HttpOnly`, `Secure`, `SameSite=Strict`, one year, renewed on use. The app code never reads it, so a script on the page cannot steal it. Browsers, the installed PWA and a desktop webview all keep cookies.

**The check.** With no valid device key, every `/api/*` route answers 401 "Pair this device first". The exceptions are `/api/pair` and `/api/health`. The app then shows the pairing screen, not the unlock screen. `/relay/*` keeps `RELAY_TOKEN`. `/cal/*` keeps its own secret, because Google cannot pair.

**Remove a device.** Settings lists the paired devices by name and last seen. Delete marks the key revoked in D1, and its next call gets 401 at once. The device then clears its notes. Adds that did not send stay on it until the owner links it again ([lock.md](../intent/lock.md) aim 7).

**The Home Screen on an iPhone or iPad.** The owner links in the browser and saves the app to the Home Screen after that. The link carries over, so the owner does not link twice:

- From iOS 17.2, Safari copies the cookies of the page into the Home Screen app when it is added ([WebKit, Safari 17.2](https://webkit.org/blog/14787/webkit-features-in-safari-17-2/)). The device key and the session are cookies. The copy occurs once, so the tip must come after the link.
- The browser and the Home Screen app then hold the same key. They are one row in Devices, and a delete stops both.
- No other storage is copied, so the Home Screen app has no notes at first. It asks for the app password once, then loads them.
- A test by other developers saw the copy work for `HttpOnly` and `SameSite=Strict` cookies on iOS 26.5, on a public address only ([report](https://github.com/WeGotWorkspace/WeGotWorkspace/pull/2469)). Not known: iPhone browsers other than Safari. Before iOS 17.2, the Home Screen app asks for a code.
- **If the check on a real iPhone fails** (step W8d), use a one-time hand-over in the saved address. After the link, the page points to a manifest from the Worker. Its `start_url` holds a hand-over code for this device, which works once and ends after 10 minutes. The Home Screen app gives the code to the Worker at its first open and gets the device key. Do not build this before the check.

**The home server.** The app that `brain serve` serves on the home server itself does not go through the Worker, so it needs no pairing.

### The Worker for devices (step W5a)

Today `worker/src/pair.ts` makes a code, pairs, lists the devices and deletes one. No app code calls these routes. The check is off (`PAIRING`) until W8a, W8c and W5c are on the owner's devices.

- `PATCH /api/devices/<id>` takes `{ name }`, 1 to 60 letters. It needs a device key and a session, as the delete does. A device can rename each device.
- `devices` gets a column `type`: `phone`, `tablet`, `laptop` or `desktop`, for the icon. The new device sends it with the code. No type gives the laptop icon.
- `POST /api/pair` takes the code with no name, because D1 asks for the name after the code. Today an empty name becomes "This device". The name stays empty until the new device sends it to the rename route. While the name is empty, that call needs the device key only. An empty name means "linking", and the list says so.
- A wrong code and an expired code give two answers: `wrong` and `expired`. Today both give one text with 400. The Worker deletes expired codes when it makes a new one. Keep each one for a day, so it can tell them apart.
- The owner never sees "too many tries" for a code (owner, 2026-12-26). Take the limit of 5 tries for each client off `pair`. Keep the limit of 200 tries in one window for all clients: a code has 32^8 forms, so 200 guesses are no risk. The limits on the app password (`unlock`) stay.
- `ops/phone.sh` adds the column to a database that is there already, as `add_from_column` does. `worker/schema.sql` and a new file in `worker/migrations/` get it too.
- Done when: Worker tests cover a rename, a name that is empty or too long, a pair with no name and then a name, a second name with no session (401), both code answers, a sixth wrong code that still answers `wrong`, the limit for all clients, and a rename with no device key (401).

### The first pages on a new device (steps W8a to W8d)

The mock D1 is the spec for the look and the texts: "Mocks/Devices" in Storybook, `app/src/mocks/pairing.stories.tsx`. It waits for the owner's yes (owner task A).

**Step W8a, link with a code.** The app shows these pages, not the unlock page, when a route answers 401 "Pair this device first".

- `/pair#<code>`, from the phone's camera app, skips the two choices and checks the code at once. Take the code out of the address after the read (`history.replaceState`).
- The code goes to `POST /api/pair` with the device type. Then the name goes to `PATCH /api/devices/<id>` and the app password to `POST /api/unlock`. Send the name once. A wrong password keeps the page open with the name in it.
- If the app closes after the code and before the name, the device has a key and no name. Keep the `id` from the pair answer on the device until the name is sent. While it is there, the next open shows the name page. `GET /api/devices` cannot tell the app this, because it needs a session.
- One error page holds `wrong`, `expired` and no network. "Try again" goes back to the page that the owner came from. There is no page for too many tries. A 429 shows the `wrong` page.
- Until W8b, "Scan QR code" does not show, and the first page is the code page.
- The app on the home server never shows these pages.
- Words go to a new `app/src/content/pairing.ts`.
- Done when: tests cover a typed code, a code in the address, each of the three errors, a wrong password, a name that did not send, an app closed after the code, and a device that is linked already.

**Step W8b, scan in the page.** The camera opens on a tap on "Scan QR code".

- Safari on an iPhone cannot read a QR by itself ([BarcodeDetector](https://caniuse.com/mdn-api_barcodedetector)), so `qr/decode.js` reads it, from the package `qr`. Load it only on this page. It is plain JavaScript, and the content rules of the app (`app/public/_headers`) refuse WebAssembly.
- The scan has no button. The camera reads all the time, and the page goes on as soon as it finds the QR (owner, 2026-12-26).
- The scan takes a QR only when its address is this app and its path is `/pair`. It uses the code and never opens the address.
- The camera stops when the page closes, when the app goes to the background and after a good scan. No picture is kept or sent.
- With no camera, or with a "no" to the camera, the page offers "Enter code".
- Done when: tests cover a good QR, a QR of another address, a "no" to the camera, no camera, and a camera that stops on each way out. The owner scans a real QR on a phone.

**Step W8c, a deleted device.** The next call of a deleted device gets 401. The app clears its notes and shows the "deleted" page of D1.

- `resetVault()` clears every store today, also the queue and its key. A new function clears the notes, vectors and drafts. It keeps the queue and the password record that opens it.
- After the new link, the app password opens the queue. Then the adds sync by themselves. D1 says nothing about them (owner, 2026-12-26).
- If the app password changed in between, the queue cannot open. The app clears it and says so, as today ([lock.md](../intent/lock.md) aim 5).
- Done when: tests cover a deleted device with and without adds in its queue, no note left on it, a new link with the same password, and one with a changed password.

**Step W8d, the Home Screen tip.** It shows once, after the first link, only in a browser on a phone or tablet. It does not show in the Home Screen app (`display-mode: standalone`). A key in `lib/storage/keys.ts` keeps "seen".

- Done when: tests cover a phone browser, the Home Screen app, a laptop and a second open.
- **The check on a real iPhone,** by the owner. Link in Safari with a code from the camera app. Save to the Home Screen and open the app there. It shows no link page, asks for the app password once, and shows the notes. Open it again after a week: it is still linked. Do the first part once in another iPhone browser. If a check fails, build the hand-over in "The Home Screen on an iPhone or iPad" as a new step.
- Then delete the D1 mock, but keep each file that F1, C1 or S1 imports.

### The Devices pages

The mock F1 is the spec for the look and the texts: "Approved/Devices" in Storybook, `app/src/mocks/devices.stories.tsx`. The owner approved it with small fixes on 2026-12-26.

**Step W5b, the code and QR part.** One part in `app/src/components/` draws the QR and the code. F1 and "Link a device" use it.

- It asks `POST /api/pair/code` when it opens. It asks for a new code when `expires_in` ends, and when the page shows again after the time is up. It never shows an expired code.
- If no code comes, it shows the error page with "Try again". Offline, it shows the offline page and no code.
- The package `qr` makes the QR on the device (owner's pick, 2026-12-26). It has no dependencies, and the code never goes to another service. `pairing-qr.tsx` in the mocks shows how to draw it with the tokens.
- Done when: tests with a fake clock cover the renewal, a failed renewal, a page that was hidden past the end, and the QR content `https://<app address>/pair#<code>`.

**Step W5c, the pages in Settings.** `/settings/devices`, `/settings/devices/add` and `/settings/devices/<id>`. Until the Settings of C1 are built, a row "Devices" in the Settings of today opens the first one.

- The list comes from `GET /api/devices`. The app keeps no copy, so offline and a list that did not load show the pages with a drawing, as in step U2a, with "Try again" (`copy.states.tryAgain`). "Adds that did not send" shows only for this device, from `useOutboxCount`. The Worker does not know the count of another device.
- "Add a device" asks for the list again every 3 seconds while it is open. A new row with no name is "linking". It is "linked" when the name comes.
- Delete another device: the Worker stops its key at once. That device clears its notes when it next opens and keeps its unsent adds (step W8c).
- Delete this device: it asks first, and names the count of adds that did not send. "Send now" calls `flush()`. After the yes, it calls `DELETE`, then does the same clear as step W8c, and shows the "deleted" page of D1. If `DELETE` fails, it clears nothing.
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
4. What makes the QR in the terminal and in the app? The package `qr` in the root `package.json`, used by both (owner's pick, 2026-12-26).
5. Does a `SameSite=Strict` cookie reach the Worker from the Tauri webview on macOS? If not, the menu bar app sends the key as a header.
6. Does a cookie set in Safari reach the Home Screen app on iOS? Yes, from iOS 17.2, by the WebKit notes. See "The Home Screen on an iPhone or iPad". The check on a real iPhone is in step W8d.

## Not in this spec

- A native phone app (Tauri, Capacitor). The PWA covers the need.
- Tailscale. An owner may use it, but setup never needs it.
- Workers VPC is in open beta and free today. If its price or shape changes, `MAC_ORIGIN` still works with a domain.

Sources: [Workers VPC](https://developers.cloudflare.com/workers-vpc/get-started/), [beta post](https://blog.cloudflare.com/workers-vpc-open-beta/).
