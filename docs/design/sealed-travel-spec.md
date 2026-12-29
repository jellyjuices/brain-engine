# Spec: Lock everything on the way

**Intent:** the notes, to-dos, adds, searches and voice of the owner travel locked between a device and the home server. Cloudflare carries them and cannot read them. The keys are exchanged when the owner links the device with the QR. Track: [W](../roadmap/no-domain.md), steps W14a to W14g. Intent: [lock.md](../intent/lock.md). Pairing today: [no-domain-spec.md](no-domain-spec.md), "Pair a device".

The owner asked for this on 2026-12-29: exchange the key in the pairing QR, and lock everything, not only the inbox. The rest of this file is the agent's design. Nothing here is built.

## Today

- HTTPS and the tunnel lock each part of the trip. The Worker opens the data in the middle.
- The D1 table `inbox` keeps adds as plain text until the home server gets them.
- The Worker holds `SERVER_TOKEN`, which opens the owner's routes of `brain serve`. So a lock on the data alone is not enough: the Worker could ask for the notes itself.

## The key exchange

1. The home server makes one key pair on its first run and keeps it in `<brain>/.config/`, mode 600. The private key never leaves it.
2. The QR holds the pairing code and a link secret: `https://<app address>/pair#<code>.<secret>`. The secret is 128 random bits, works once and expires with the code. The `#` part never reaches the Worker, and the app never sends the secret.
3. The new device makes its own key pair. The private key cannot be exported and stays in the browser's store.
4. The device sends its public key to the home server through the Worker, with a proof made from the secret. The home server checks the proof, saves the public key, and answers with its own public key and a proof.
5. Each side checks the other's proof. The Worker does not know the secret, so it cannot swap a key or add a device of its own.

**Where the secret comes from.** The home server makes it for the QR on its own screen. For a QR in Settings on a linked device, that device makes it and sends it to the home server in a locked request.

**A typed code.** The 8 letters go to the Worker, so they cannot also be the secret. A device with no camera types 16 more letters, which are the secret. The mock (W14a) shows how.

**The 4 symbols.** Today the Worker draws the symbols that both devices show before the approval, so it could show a false pair.
When W14d lands, the symbols must come from the transcript of the key exchange, worked out on each device, so the Worker cannot forge them.

**Crypto.** Only what browsers and Node have built in (WebCrypto), with no new package: ECDH P-256, HKDF-SHA-256, HMAC-SHA-256 and AES-256-GCM. Each direction has its own key.

## Locked requests

- The app sends each home server request to one route, `POST /api/sealed`. The real path, method, body and type are inside the locked part. The answer comes back the same way, with its real status inside.
- Outside the locked part there is only the version, the device id, a request id and the time. All of them are tied to the locked part, so a change to one makes it fail.
- The home server refuses a request id it saw before and a time that is too old. A device with a wrong clock gets the server time and tries once more.
- Voice (60 s of audio) travels locked too, so the size limit and the wait limit of the voice route must hold for `/api/sealed`.
- The app on the home server itself does not use this. It never goes through the Worker.

## The inbox

- D1 keeps the id, the device id, the time it came in and one locked blob. No text, tags or note paths.
- The Worker checks only the size and the id. The home server checks the text and the paths when it pulls.
- An add that the home server cannot open stays in the inbox, and the app on the home server says so. It is never deleted without a word.
- The app locks an add when it sends it, not when it saves it. An add made offline before the device is linked again still syncs.

## Shut the old way

- The Worker gets a token of its own. It opens `/api/sealed` and the calendar feed, and nothing else. `SERVER_TOKEN` leaves the Worker and gets a new value.
- The home server refuses every plain request that comes through the tunnel, except the calendar feed.
- A deleted device loses its public key on the home server at once, not only its row in D1.

## What Cloudflare can still see

- When a device connects, which device it is, its name, and how much data it sends.
- The app password when the owner unlocks, because the Worker checks it. The password never makes or opens a travel key.
- The calendar feed, when it is on. A calendar app cannot open locked data.
- The door for an AI app (track M), when it is on.
- **The app page comes from Cloudflare.** A person who controls the Cloudflare account can change the page so that it reads the notes on the device. This design does not stop that. Two-step sign-in on the Cloudflare account matters.

A person who steals the private key of the home server and has old recorded traffic can open that traffic.

## The Home Screen on an iPhone or iPad

Safari copies only cookies into the Home Screen app. The travel key is not a cookie, and must never be one, because the Worker reads cookies. So the Home Screen app has no key at first.

- **Pick:** the owner scans a QR once more, inside the Home Screen app. The app then has a key pair of its own.
- This changes the approved mock D1 and the Home Screen tip (W8d). The owner sees it as a mock first.

## Steps

- **W14a, the mock (Small).** The changed pages: the longer typed code, the second scan in the Home Screen app, "Link this device again" for a device from before, and an add that could not be opened. Done when the owner approves it.
- **W14b, the shared lock code (Small).** One module in `engine/shared/` makes keys and proofs, locks and opens. Done when tests cover a round trip, a changed byte in each part, a wrong device, a wrong direction and a wrong secret.
- **W14c, the home server (Medium).** The key pair, the link secret, the saved device keys and `/api/sealed`, which hands the opened request to the same routes as today. Done when tests cover a used secret, an expired one, a repeated request, an old time, a deleted device, and that an agent token cannot use it.
- **W14d, link with keys (Medium).** The QR, the typed code, the exchange in the app and the Worker route that passes it on. Needs W14a. Done when tests cover each way to link and a Worker that swaps a key, which must fail.
- **W14e, every request (Medium).** `app/src/lib/sync/api.ts` locks and opens each home server request. Unlock, lock, pairing and the device list stay with the Worker. Done when a test runs the app calls through a Worker that records them, and finds no note text.
- **W14f, the inbox (Medium).** The locked blob in D1, the pull and the check on the home server. Old plain rows still come in. Done when a test finds no text, tag or path in D1.
- **W14g, shut the old way (Medium).** The Worker's own token, no plain requests through the tunnel, and setup that does all of it. A security review comes before the deploy. Done when a call with the Worker's token reaches only the two routes.

W14c to W14f keep the old way open, so a device from before still works. W14g shuts it after each device of the owner is linked again.
