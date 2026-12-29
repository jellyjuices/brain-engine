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
6. **Lost tunnel.** The VPC call fails like a tunnel down today. The app says "Your home server is offline" and changes wait in the D1 inbox.

## First run: set it up, then put it online

The owner is not technical. Nobody puts an empty brain online. So the brain is set up and used on the home server first, and goes online last.

**Part 1, Terminal, once.** The owner pastes one command, `ops/start.sh`. It installs what is missing (Homebrew, Node, `cloudflared`), runs `npm install`, then `setup.sh` with only the notes folder question. It stops the home server from sleeping, starts `brain serve`, and opens the setup helper in the browser. No Cloudflare yet. The helper, voice and Hex are switches in Settings later.

**Part 2, the setup helper, then the first intake.** The helper is designed: [setup-helper-spec.md](brand/setup-helper-spec.md) and its mock. It asks the folder, the look and the name, then opens the app on this computer. There the owner does the first intake ([intake-tracks.md](intake-tracks.md)). The brain works here with no Cloudflare at all.

**The order in the app:** welcome, "Link an agent", the first intake, "Link a device", all set. The mocks S1, H1 and G1 show it ("Approved/Onboarding", `app/src/mocks/onboarding.stories.tsx`). What they cannot show is in [onboarding-spec.md](onboarding-spec.md).

**Part 3, "Link a device".** A part of the app on the home server, after the first intake. It can be skipped, and it stays in Settings on the home server. It never shows on another device. On screen the word is "link", never "pair". The owner signs in to Cloudflare once, gives a Brain URL and an app password, and puts the brain online. `MAC_HOST` is never asked again. Steps W11a to W11f.

`write-config.sh` writes `workers_dev = true` always, the custom domain route only when `APP_HOST` is set, and the `[[vpc_services]]` binding when `VPC_SERVICE_ID` is set. Each step is safe to run again.

### One command to start (step W4a)

- `ops/start.sh` does part 1. It runs `setup.sh`, and asks only for the notes folder. It skips the keys of `setup.sh` and the outside tools.
- A job `com.brain.awake` runs `caffeinate -i`, so the home server does not sleep and nobody types a computer password.
- It ends when `GET /api/health` answers, then opens the setup helper (L10b). Until L10b is built, it opens the app.
- A second run changes nothing that is there already. `--dry-run` prints each step, as `setup.sh` does.
- Done when: a test runs it with fake `brew`, `npm` and `launchctl`, for a new computer, a second run, a missing Homebrew and a "no" to an install. The owner runs it once on a computer with no brain.

### The same in Terminal (step W4b)

- `ops/start.sh --online` calls the engine code of W11a to W11c, so there is one way to go online. It shows the QR and the code in Terminal at the end, with the package `qr`.
- It moves an owner of today: see "Moving an existing owner".
- `phone.sh` goes. The scripts that name it (`setup.sh`, `setup-calendar.sh`, `worker-secrets.sh`) and `AGENTS.md` follow. The owner deletes `ops/go-live.sh`, because agents may not change it.
- Rewrite `docs/phone-setup.md` for the one path.
- Done when: tests with fakes cover a new owner, an owner with a domain, and a second run. No file names `phone.sh`.

## Pair a device

A device must be paired once before it can unlock. The app password stays separate. So the Worker needs two things on every call: a device key, then the password session. A stranger with the address cannot reach the unlock screen, so they cannot guess at the password.

**The QR.** It holds the app address and a pairing code: `https://<app address>/pair#<code>`. The code is in the `#` part, so it never reaches a server log.

- A code works once and expires after 10 minutes. A photo of the QR is no use after the first scan.
- A screen that shows a code makes a new one at once when the time is up. It never shows an expired code (owner, 2026-12-26).
- The code is 8 letters and digits, shown under the QR, so a device with no camera can type it.
- Steps W14a to W14g add a link secret to the QR, so the device and the home server exchange keys and lock everything on the way. Spec: [sealed-travel-spec.md](sealed-travel-spec.md).

**Where a code comes from.**

- The first one shows at the end of "Link a device" (step W11f). The home server asks the Worker with `RELAY_TOKEN`, which only it holds.
- Settings, "Add a device", on any paired and unlocked device. It shows a QR and the typed code. See "The Devices pages" below.

**The claim.** The app posts the code, the suggested name and the device type to `POST /api/pair`. The Worker checks the code, deletes it, and makes a device key. It stores only a hash of the key in D1, in `pair_claims`. A claim is not a device yet: its key opens nothing but `GET /api/pair/claim`, which says `waiting`, `approved` or `gone`. The new device asks every 2 seconds.

**The 4 symbols.** The Worker draws 4 symbols from a list of 32 (`engine/shared/pairing/symbols.ts`) and keeps them with the claim. The new device and the trusted device both show them, with their names. The owner approves only if they match, so a stranger who took the code first is seen.

**The approval.** A trusted device is a paired and unlocked device, or the home server with `RELAY_TOKEN`. "Add a device" asks for the claims every 3 seconds and shows the name, the type and the symbols, with Refuse and Approve.

- `GET /api/pair/claims` lists the claims. `POST /api/pair/claims/<id>` approves one and `DELETE /api/pair/claims/<id>` refuses one. The home server uses the same three under `/relay/claims`. Each answer names one id, so a tap never approves a newer claim.
- These three routes need a row in `devices` and a session, or the relay token, with `PAIRING` on or off. A claim cannot approve itself.
- A claim ends after 2 minutes. The next pairing call then deletes its row. Approve moves it to `devices`, and refuse deletes it.
- The new device says "refused" or "the time is over", and "Start again" asks for a new code. The app keeps the claim in `LOCAL.approvalWait`, so a reload shows the same symbols.
- After the approval, the new device asks for the name and the app password. It unlocks first, then sends the name.
- The approval step and the 401 for a pending device hold only with `PAIRING` on. With it off, the Worker checks no device key, and the app never sends a code.

**Where the key lives.** The Worker sets it as a cookie: `HttpOnly`, `Secure`, `SameSite=Strict`, one year, renewed on use. The app code never reads it, so a script on the page cannot steal it. Browsers, the installed PWA and a desktop webview all keep cookies.

**The check.** With no valid device key, every `/api/*` route answers 401 "Pair this device first". The exceptions are `/api/pair`, `/api/pair/claim` and `/api/health`. The app then shows the pairing screen, not the unlock screen. `/relay/*` keeps `RELAY_TOKEN`. `/cal/*` keeps its own secret, because Google cannot pair.

**Remove a device.** Settings lists the paired devices by name and last seen. Delete marks the key revoked in D1, and its next call gets 401 at once. The device then clears its notes. Changes that did not sync stay on it until the owner links it again ([lock.md](../intent/lock.md) aim 7).

**The Home Screen on an iPhone or iPad.** The owner links in the browser and saves the app to the Home Screen after that. The link carries over, so the owner does not link twice:

- From iOS 17.2, Safari copies the cookies of the page into the Home Screen app when it is added ([WebKit, Safari 17.2](https://webkit.org/blog/14787/webkit-features-in-safari-17-2/)). The device key and the session are cookies. The copy occurs once, so the tip must come after the link.
- The browser and the Home Screen app then hold the same key. They are one row in Devices, and a delete stops both.
- No other storage is copied, so the Home Screen app has no notes at first. It asks for the app password once, then loads them.
- A test by other developers saw the copy work for `HttpOnly` and `SameSite=Strict` cookies on iOS 26.5, on a public address only ([report](https://github.com/WeGotWorkspace/WeGotWorkspace/pull/2469)). Not known: iPhone browsers other than Safari. Before iOS 17.2, the Home Screen app asks for a code.
- **If the check on a real iPhone fails** (step W8d), use a one-time hand-over in the saved address. After the link, the page points to a manifest from the Worker. Its `start_url` holds a hand-over code for this device, which works once and expires after 10 minutes. The Home Screen app gives the code to the Worker at its first open and gets the device key. Do not build this before the check.

**The home server.** The app that `brain serve` serves on the home server itself does not go through the Worker, so it needs no pairing.

### The Worker for devices (step W5a)

`worker/src/pair.ts` makes a code, takes a claim, lists the devices and deletes one. `worker/src/claims.ts` holds the claims. The check (`PAIRING`) is on in `worker/wrangler.example.toml` since 2026-12-29, and it starts at the next deploy.

- `PATCH /api/devices/<id>` takes `{ name }`, 1 to 60 letters. It needs a device key and a session, as the delete does. A device can rename each device.
- `devices` gets a column `type`: `phone`, `tablet`, `laptop` or `desktop`, for the icon. The new device sends it with the code. No type gives the laptop icon.
- `POST /api/pair` needs a name of 1 to 60 letters. A bad name is 400 and does not use the code. A device from before the claims can have an empty name: the list shows it as "linking", and its first rename needs the device key only.
- A wrong code and an expired code give two answers: `wrong` and `expired`. Today both give one text with 400. The Worker deletes expired codes when it makes a new one. Keep each one for a day, so it can tell them apart.
- The owner never sees "too many tries" for a code (owner, 2026-12-26): the app shows a 429 as a wrong code. `pair` takes 20 tries in 15 minutes from one client, and 200 from all clients. One IPv6 home network (/64) counts as one client. So one caller cannot lock out the owner. A caller with 10 or more networks still can. The limits on the app password (`unlock`) stay.
- At most 5 codes live at one time. A new code past that removes the oldest.
- `ops/phone.sh` adds the column to a database that is there already, as `add_from_column` does. `worker/schema.sql` and a new file in `worker/migrations/` get it too.
- Done when: Worker tests cover a rename, a name that is empty or too long, a second name with no session (401), both code answers, 20 wrong codes that answer `wrong` and then a 429 for that client only, the limit for all clients, and a rename with no device key (401).

### The first pages on a new device (steps W8a to W8d)

The mock D1 is the spec for the look and the texts: "Approved/Devices" in Storybook, `app/src/mocks/pairing.stories.tsx`. The owner approved it on 2026-12-26.

**Step W8a, link with a code.** The app shows these pages, not the unlock page, when a route answers 401 "Pair this device first".

- `/pair#<code>`, from the phone's camera app, skips the two choices and checks the code at once. Take the code out of the address after the read (`history.replaceState`).
- The code goes to `POST /api/pair` with the suggested name and the device type. After the approval, the app password goes to `POST /api/unlock`, then the name to `PATCH /api/devices/<id>`. A wrong password keeps the page open with the name in it.
- If the app closes after the approval and before the password is right, the app keeps the `id` on the device. While it is there, the next open shows the name page. `GET /api/devices` cannot tell the app this, because it needs a session.
- One error page holds `wrong`, `expired` and no network. With no network, "Try again" sends the same code again. For the other two, it goes back to the page that the owner came from, with an empty code. There is no page for too many tries. A 429 shows the `wrong` page.
- Until W8b, "Scan QR code" does not show, and the first page is the code page.
- The name of the brain shows only after the link, so a stranger with the address does not see it. It comes from `/api/look`, which is behind the lock. After step L8, the web manifest is public and holds the name, because the Home Screen needs it there.
- The app on the home server never shows these pages.
- Words go to a new `app/src/content/pairing.ts`.
- Done when: tests cover a typed code, a code in the address, each of the three errors, a wrong password, a name that did not send, an app closed after the code, and a device that is linked already.

**Step W8b, scan in the page.** The camera opens on a tap on "Scan QR code".

- Safari on an iPhone cannot read a QR by itself ([BarcodeDetector](https://caniuse.com/mdn-api_barcodedetector)), so `qr/decode.js` reads it, from the package `qr`. Load it only on this page. It is plain JavaScript, and the content rules of the app (`app/public/_headers`) refuse WebAssembly.
- The scan has no button. The camera reads all the time, and the page goes on as soon as it finds the QR (owner, 2026-12-26).
- The scan takes a QR only when its address is this app and its path is `/pair`. It uses the code and never opens the address.
- The camera stops when the page closes, when the app goes to the background and after a good scan. No picture is kept or sent.
- With no camera, or with a "no" to the camera, the page offers "Type the code". The mock says "Camera access is off" for a "no". With no camera, say "No camera".
- Done when: tests cover a good QR, a QR of another address, a "no" to the camera, no camera, and a camera that stops on each way out. The owner scans a real QR on a phone.

**Step W8c, a deleted device.** The next call of a deleted device gets 401. The app clears its notes and shows the "deleted" page of D1.

- `resetVault()` clears every store today, also the queue and its key. A new function clears the notes, vectors and drafts. It keeps the queue and the password record that opens it.
- After the new link, the app password opens the queue. Then the changes sync by themselves. D1 says nothing about them (owner, 2026-12-26).
- If the app password changed in between, the queue cannot open. The app clears it and says so, as today ([lock.md](../intent/lock.md) aim 5).
- Done when: tests cover a deleted device with and without changes in its queue, no note left on it, a new link with the same password, and one with a changed password.

**Step W8d, the Home Screen tip.** It shows once, after the first link, only in a browser on a phone or tablet. It does not show in the Home Screen app (`display-mode: standalone`). A key in `lib/storage/keys.ts` keeps "seen".

- Done when: tests cover a phone browser, the Home Screen app, a laptop and a second open.
- **The check on a real iPhone,** by the owner. Link in Safari with a code from the camera app. Save to the Home Screen and open the app there. It shows no link page, asks for the app password once, and shows the notes. Open it again after a week: it is still linked. Do the first part once in another iPhone browser. If a check fails, build the hand-over in "The Home Screen on an iPhone or iPad" as a new step.
- Then delete the D1 mock, but keep each file that F1, C1 or S1 imports.

### The Devices pages

The mock F1 is the spec for the look and the texts: "Approved/Devices" in Storybook, `app/src/mocks/devices.stories.tsx`. The owner approved it with small fixes on 2026-12-26.

**Step W5b, the code and QR part.** One part in `app/src/components/` draws the QR and the code. F1 and "Link a device" use it.

- It asks `POST /api/pair/code` when it opens. It asks for a new code when `expires_in` ends, and when the page shows again after the time is up. It never shows an expired code.
- If no code comes, it shows the error page with "Try again". Offline, it shows the offline page and no code.
- The package `qr` makes the QR on the device (owner's pick, 2026-12-26). It has no dependencies, and the code never goes to another service. `components/pair-code/pair-qr.tsx` draws it with the tokens.
- Done when: tests with a fake clock cover the renewal, a failed renewal, a page that was hidden past the end, and the QR content `https://<app address>/pair#<code>`.

**Step W5c, the pages in Settings.** `/settings/devices`, `/settings/devices/add` and `/settings/devices/<id>`. Until the Settings of C1 are built, a row "Devices" in the Settings of today opens the first one.

- The list comes from `GET /api/devices`. The app keeps no copy, so offline and a list that did not load show the pages with a drawing, as in step U2a, with "Try again" (`copy.common.tryAgain`). "Still syncing" shows only for this device, from `useOutboxCount`. The Worker does not know the count of another device.
- "Add a device" asks for the claims and the list every 3 seconds while it is open. A claim takes the place of the code until the owner answers. After Approve, the page says the device is linked. After Refuse, it shows a new code.
- Delete another device: the Worker stops its key at once. That device clears its notes when it next opens and keeps the changes that still sync (step W8c).
- Delete this device: it asks first, and names the count of changes that still sync. "Sync now" calls `flush()`. After the yes, it calls `DELETE`, then does the same clear as step W8c, and shows the "deleted" page of D1. If `DELETE` fails, it clears nothing.
- The Worker holds the list, not the home server. So no error here names the home server.
- With `PAIRING` off, there is no device to list, and the row "Devices" does not show. On the home server it does not show until step W11e. The list there has no "this device".
- Words go to a new `app/src/content/devices.ts`.
- Done when: tests cover the list with this device first, a rename, a delete of each kind, a delete that fails, changes that still sync, offline, and a claim that is approved, refused, too late and not sent. The owner links a real phone with the QR and deletes it. Then delete the F1 mock, but keep each file that D1 or C1 imports.

## Desktop and menu bar

**Desktop.** Any computer opens the app address in a browser and pairs with the typed code or the QR link. Chrome and Edge can install it as an app. Safari on macOS can add it to the Dock. Each of these is a paired device like a phone.

**Menu bar.** The intent asks for a menu bar popover on macOS ([system.md](../intent/system.md) aim 3). A small Tauri app gives this popover on any Mac, home server or not.

- The popover shows the same web app. The menu bar app has no screens of its own, except the one for an address that does not answer. So there is still one app to build and test.
- The Mac builds the menu bar app from this repo. A local build needs no Apple signing fee. It does need the Rust tools.
- SwiftBar stays until the menu bar app does all that SwiftBar does.
- Windows and Linux trays can come later from the same Tauri app.

### What SwiftBar shows today

SwiftBar runs only on the home server, because it reads the brain folder. The source is `ops/swiftbar/brain.5m.sh` and `engine/src/interface/swiftbar.ts`.

| SwiftBar today                                                                                | Menu bar app                                                              |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| The `scribble` icon in the menu bar                                                           | Keep. Draw it as a template image, so it follows a light or dark menu bar |
| The number of items to sort in the Inbox, next to the icon. No number at 0                    | Keep                                                                      |
| The number changes after each change on the home server, and each 5 minutes                   | Keep the 5 minutes. A change in the popover changes the number at once    |
| A click opens a popover, 400 wide and 680 high, on the To-dos page of `http://127.0.0.1:8787` | Keep the size. For the page, see open question 2                          |
| A warning icon and one line of text when there is no brain folder or no Node                  | Keep the warning icon. Use it when the address does not answer            |
| The menu items of SwiftBar are hidden                                                         | A right click shows three items: "Reload", "Open in browser" and "Quit"   |

### The popover

- **Size:** 400 wide and 680 high, as today. On a screen with less height, it takes the height that there is. It cannot be resized. The app shows its small screen layout.
- **Place:** below the menu bar icon. There is no window frame and no Dock icon.
- **Open and close:** a click on the icon or the keyboard shortcut opens it. The same action closes it. Escape and a click outside also close it. When the app has a use for Escape, such as a panel that is open, the app gets it first.
- **State:** a closed popover keeps its page and the text that the owner typed.
- **Links:** a link to another site opens in the default browser.
- **No answer:** the popover shows "Cannot reach the brain" and a "Try again" button.

### The keyboard shortcut

One global shortcut opens and closes the popover from any app. The keys are open question 1. If another app holds the keys, the menu bar app starts with no shortcut and the right click menu says so.

### Which address, and how it pairs

The menu bar app keeps one address in its own folder in `~/Library/Application Support/`.

- **On the home server:** the local address, `http://127.0.0.1:8787`. It needs no Cloudflare and no pairing, as SwiftBar today.
- **On another Mac:** the app address. The menu bar app is one more paired device. The popover shows the pages in "The first pages on a new device". The owner gets a code from Settings, "Add a device", and types it. The device has its own row in Devices, apart from a browser on the same Mac.
- The webview keeps the device key and the session cookies. The menu bar app never reads them.
- A delete in Devices works as for each other device.

### The number next to the icon

The web app knows the number: it uses the same `toSort` code as the engine. Inside the menu bar app, the web app sends the number to the menu bar app through one Tauri command. The command takes a number and nothing else. Only the saved address may call it. The menu bar app asks for a new number each 5 minutes. With a locked app or no link, the icon shows no number.

### Not checked yet

Step W10a checks these in the Tauri webview, on a real Mac:

- The device key cookie stays after a restart (open question 5 of the W1 check).
- The service worker runs, so the app opens with no network.
- The microphone works for voice. It needs a use text in `Info.plist`.
- The unlock with a fingerprint. If it does not work, the popover uses the password only.

### Step W10 in four steps

**W10a, the popover (Medium).** Needs W5c, which gives a code in Settings.

- Put the Tauri project in `ops/menubar/`. Add its tool to the root `package.json`.
- Show the icon and the popover with the size and the behaviour above, at a saved address.
- Done when: a build on the owner's Mac shows the icon and no Dock icon. The popover opens and closes by each way above. On another Mac, the owner links it with a typed code, and it is still linked after a restart. Each item in "Not checked yet" has a result in this spec.

**W10b, shortcut, menu and start (Small).** Needs W10a and open questions 1 to 3.

- Add the global shortcut, the right click menu, the start at login and the warning state.
- Done when: the shortcut opens and closes the popover from another app. Each of the three menu items works. With the home server off on a first load, the icon shows the warning and "Try again" loads the app when the home server is back.

**W10c, the number (Medium).** Needs W10a.

- Add the command in the menu bar app and the call in the web app.
- Done when: a test covers the call inside the menu bar app, no call in a browser, a locked app and a count of 0. On the Mac, the number matches SwiftBar. With the popover closed, an add from another device changes the number in 5 minutes or less.

**W10d, setup builds it, and SwiftBar goes (Medium).** Needs W10b and W10c.

- `ops/menubar.sh` builds and installs the app, on the home server or another Mac. It asks for the address on another Mac. `setup.sh` calls it on the home server. It is optional. With no Rust tools, it says how to get them and goes on.
- After a good install, setup removes the SwiftBar link. Then delete `ops/swiftbar/`, `brain swiftbar`, the SwiftBar check in `brain doctor` and the menu bar refresh in `brain serve`.
- Done when: tests with fakes cover a yes, a no, no Rust tools, a failed build that keeps SwiftBar, and a second run. `--dry-run` changes nothing. No file names `brain swiftbar`.

### Open questions for the owner

1. **Which keyboard shortcut?**
   - Pick: Control + Option + B. "B" is for brain, and few apps use these keys.
   - Option + Space. It is faster to press, but other launcher and AI apps often use it.
2. **Which page does the popover open on?**
   - Pick: the page that the owner left, and To-dos the first time. A half typed add is never lost.
   - To-dos each time, as SwiftBar today.
3. **Does the menu bar app start at login?**
   - Pick: yes. The number is always there.
   - No. The owner starts it by hand.

## The MCP door

The owner's own AI app adds to the brain and runs intake through `/mcp` in `brain serve` ([track M](../roadmap/door.md)). `brain serve` checks the agent token and a rate limit of 120 calls a minute on every call. Settings makes or revokes the token, and a revoked token stops at once.

- **With a domain:** the host `brain-mcp.<domain>` on the same tunnel. The tunnel sends only `/mcp` there, and every other path gets 404 at the edge. A Cloudflare Access app guards the host with one rule: only the owner's email. Managed OAuth is on. An Access service token is the fallback for an app that fails the OAuth step.
- **With no domain:** as W1 finds. Pick: Access on the `workers.dev` address if it works. If not, the Worker passes `/mcp` through the VPC binding, behind the agent token only.
- There is one agent token, and Hex uses it too. It shows on screen once. The pages are in [onboarding-spec.md](onboarding-spec.md), steps W12c and M5.

## Moving an existing owner

1. Run the new setup. It adds the VPC service and the binding, and keeps `APP_HOST`.
2. Deploy. The Worker now uses `HOME` and asks each device to pair.
3. Pair each device with the code from setup. Check the app and voice from outside the house.
4. Delete the `MAC_HOST` DNS record and its tunnel ingress line. The home server has no public name after this.

Steps 2 and 4 change the live Cloudflare setup. The owner runs them or says go.

## Open questions, answered by the W1 check

1. Can one `wrangler` sign-in do it all: make the tunnel (`wrangler tunnel create`, still experimental) and get its token, make the VPC service, and set the `workers.dev` name of an account that has none? Does the owner's current tunnel `brain` (local config) work with a VPC service, or must it move to a token too?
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
