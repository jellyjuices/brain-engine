# Intent: Lock

**Intent:** only the owner opens the brain on a device, and the lock never costs them a change they made.

## Problem

- The app is on the open internet, so anyone with the address can reach it.
- A device can be lost, or left open.
- A lock that asks for the password too often makes the owner stop using the app.

## Aims

1. The app opens on "Unlock Brain". The owner types the password, or uses a fingerprint.
2. A wrong password says "Wrong password". After too many tries, the app says how many minutes to wait.
3. The app locks after the time the owner picks in Settings: 5 minutes, 1 hour, 1 day or never. The start value is 5 minutes.
4. With no signal, the owner unlocks with the password on a device that was unlocked before. A device that was never unlocked says "You're offline. Connect to unlock."
5. When the password changes on the server, the device starts clean. It clears the changes that did not sync and says so.
6. A new device is paired once before it can unlock. The owner scans a QR or types a code from setup or from Settings on a paired device. Both devices then show the same 4 symbols, and the owner approves the new device on the one they trust. Someone with only the address never sees the unlock screen.
7. The owner sees their paired devices in Settings and deletes a lost one. That device is shut out at once and clears its notes. Changes that did not sync stay on it until the owner links it again.
8. Everything the owner reads, adds and edits travels locked between a device and the home server. The keys are exchanged when the owner links the device with the QR. Cloudflare carries the data and cannot read it. The calendar feed and the door for an AI app are the exceptions. (Owner, 2026-12-29. Not built yet: steps W14a to W14g, [sealed-travel-spec.md](../design/sealed-travel-spec.md).)

## User

The owner, each time they open the app on one of their devices.

## Constraints

- The Worker checks the password and limits the tries from one device. A higher limit counts the tries from all addresses together. Unlock and pairing count apart. Pairing has both limits too, and the owner never sees them.
- The Worker refuses a change that a browser sends from another origin.
- With no session, every app route answers "locked". The exceptions are unlock and the health check.
- The device key and the password are separate. A pairing code works once and expires after 10 minutes. Spec: [no-domain-spec.md](../design/no-domain-spec.md). Aims 6 and 7 are not built yet (track W).
- The fingerprint is a choice in Settings, kept on each device. The owner still needs the password sometimes.
- "Lock after" is kept on each device.
- The app keeps its data on the device in an encrypted form. The password opens it.
- The agent token is made on the home server only. The Worker refuses that request.
- The agent token reaches only the routes that agents have as tools. Routes that export or overwrite all notes need the owner.
- The agent token never writes a file that an agent obeys: `CLAUDE.md`, `CLAUDE.local.md`, `AGENTS.md` or anything in `.claude/`.
- The words on the lock screen come from `app/src/content/lock.ts`.

## Open questions

1. This file was written from the code on 2026-12-11. The owner has not checked the Problem and the Aims.
