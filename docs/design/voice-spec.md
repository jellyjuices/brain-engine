# Voice in the Add panel

From the mock `Mocks/Voice`, story A1 (owner approved 2026-12-09). Intent: [voice.md](../intent/voice.md). Track: [W7](../roadmap/voice.md).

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

## Words

All in `app/src/content/voice.ts`.

| When | Words |
| --- | --- |
| Mic button | Speak, Stop |
| Text box while recording / making text | Speak now, Making text |
| Mic denied | The mic is off for this app. Allow it in your device settings to speak. |
| Server fails | Could not make text from that recording. Try again or type it. |
| No words heard | No words came through. Try again closer to the mic. |
| Kept offline | Recording kept. Its text goes to your journal once you are online. |
| Inbox waiting row | Spoken journal entry |
