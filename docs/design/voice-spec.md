# Voice in the Add panel

From the mock `Mocks/Voice`, story A1 (owner approved 2026-12-09). Intent: [voice.md](../intent/voice.md). Track: W7 (landed).

## Where it shows

- The Add panel in journal mode, in the tool bar, right before the full-screen button.
- Only when the home server says voice is set up (`GET /api/voice` gives `ready: true`) and this device can record. The app keeps the last answer on the device, so the mic still shows offline.
- Not for a to-do, and not for a note about a subject.

## What the owner taps

1. Tap the mic ("Speak"). The device asks for the mic the first time. The button turns to Stop, the drawer shows a chip with a timer, and an empty text box says "Speak now".
2. Tap Stop. The chip says "Making text" and the text box says "Making text".
3. The words land in the text box at the caret. Typed text stays. The owner fixes the words, then taps Add. Nothing saves before Add.

## What is sent

- The app records with `MediaRecorder` in the browser's own format, then turns it into a 16 kHz mono wav with Web Audio. whisper.cpp reads wav at 16 kHz.
- `POST /api/voice` with the wav as the body and `Content-Type: audio/wav`. The answer is `{ text }`.

## Offline

- If the home server cannot be reached, the app keeps the wav in the outbox (sealed in IndexedDB, like every write) and shows the toast "Recording kept. Its text goes to your journal once you are online."
- Inbox shows a waiting row, "Spoken journal entry", until it is sent.
- Once online, the outbox sends the wav, then adds the text as a journal entry for the day it was recorded. It shows in Inbox as a journal entry the owner can open.

## Keep the recording

From the mocks `Mocks/Voice audio` A1 and A2 (owner approved 2026-12-14). Track: VA (landed). Place: the brain's git (decisions 107 and 109).

- **Recording view (A1).** While recording, the Add panel shows a flashing red dot and the time, then a live sound wave that fills the space down to the tools. New peaks come in at the right and travel left. Each peak is the strongest sample the mic heard in that moment, with its real sign, so it goes up or down by the sound. Silence is flat. The wave keeps full height to both edges and is cut off there. No live words (owner said 2026-12-14). One Pause button with its word takes the place of the format tools; it says "Continue" when paused. The Add button is Done. Pause stops the time and the wave. Done stops, makes the text, and puts a chip for the recording above the tools. The chip has a delete button. After Done, the main button reads Save, and Save keeps the text and the recording (owner said 2026-12-15).
- **Recording view, changed (owner said 2026-12-21).** These lines win over A1 above where they differ.
  - While the owner records or pauses, the text box is hidden. The recording view takes its place.
  - Paused: the tools show a Play button and a Continue button. Play plays back what was recorded so far, and turns to Pause while it plays. Continue has the circle (record) icon and records more.
  - Live words show below the wave as the owner speaks, as in mock `Mocks/Voice audio` A1 of commit `eba76f50`: the app sends short pieces to `POST /api/voice` (whisper.cpp on the home server). Offline, or when a piece fails, no live words show and nothing else changes.
  - Done: the view shows the recording as a player (play, the fill, the time) with its delete button, and the text box comes back with the text.
  - Save: the app saves the recording, and the text goes through the same journal add as a typed entry (split into to-dos and notes, checked in Inbox).
- **What is kept.** The file the device made. The app asks for the smallest file (decision 110): Opus, mono, `audioBitsPerSecond: 16000`, about 0.12 MB a minute. It picks the first type `MediaRecorder.isTypeSupported` accepts from `audio/webm;codecs=opus`, `audio/ogg;codecs=opus`, `audio/mp4` (AAC, for older Safari, which may ignore the bitrate). The extension follows the type: `.webm`, `.ogg` or `.m4a`. No server re-encode. The wav copy goes only to `/api/voice` and is not kept.
- **Save.** After the journal add, `POST /api/journal/audio?client_id=<the add's client_id>` with the recording as the raw body and its type as `Content-Type`. The server finds the entry by its client id, writes `journal/audio/<entry file name>.<webm|m4a|ogg>`, and sets `audio: journal/audio/<name>.<ext>` in the entry's frontmatter. Same limit as `/api/voice` (25 MB). No entry for that id: 404. Sending again overwrites.
- **Read.** `GET /api/journal/audio?path=journal/<file>.md` gives `{ type, audio }`, with `audio` in base64. The app turns it into a Blob and an object URL for the player. No `audio:` or no file: 404.
- **Outbox.** The upload is its own outbox item, kind `voice-audio`, queued right after the journal add, so it sends after its entry. The offline voice item also keeps the recording, and sends it after it adds the entry.
- **Entry page (A2).** A journal entry with `audio:` shows the player first (play, the fill, the time), then the text as the note body.
- Both routes are `mcp: false`.

## Words

All in `app/src/content/voice.ts`.

| When                                   | Words                                                                   |
| -------------------------------------- | ----------------------------------------------------------------------- |
| Mic button                             | Speak, Stop                                                             |
| Text box while recording / making text | Speak now, Making text                                                  |
| Mic denied                             | The mic is off for this app. Allow it in your device settings to speak. |
| Server fails                           | Could not make text from that recording. Try again or type it.          |
| No words heard                         | No words came through. Try again closer to the mic.                     |
| Kept offline                           | Recording kept. Its text goes to your journal once you are online.      |
| Inbox waiting row                      | Spoken journal entry                                                    |
