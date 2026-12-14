# Intent: Voice

**Intent:** the owner speaks, and the words reach the brain as a journal entry that the helper splits into to-dos and notes. No typing on a low-energy day.

Hex is a plugin: the owner turns it on in Settings, and Settings shows the line to paste into Hex and the address to send to. This Settings part is not built yet (step Y5). Today `ops/setup.sh` asks about Hex and prints the line to paste.

## Problem

- Typing is the slowest way in when the owner is tired, walking or in the middle of a task.
- A thought said out loud and not kept is lost.

## Aims

1. The owner holds the Hex shortcut on a device and speaks. Hex turns the speech into text on that device, with no cloud.
2. A dictation that starts with the word "brain" goes to the brain. Hex runs a script as its output step. The script sends the text, without the word "brain", to `brain serve` as a journal entry.
3. The entry follows the journal flow: an Inbox row, the helper splits it, the owner checks the bits ([helpers.md](helpers.md) aim 2).
4. A said link or tool name ("the Figma checkout page") stays words. Only a pasted link becomes a reference ([outside-sources.md](outside-sources.md)).
5. If the home server is not reachable, the script keeps the text on the device and sends it later. Nothing is lost.
6. Any other dictation pastes into the focused app as Hex does today. The brain never sees it.
7. In the app, on any device, the owner taps a mic in the Add panel and speaks. The home server turns the audio into text with whisper.cpp. The owner can fix the text, then it becomes a journal entry like aim 2.
8. The brain keeps the recording too (owner said, 2026-12-12). The journal entry is the note, and its text is what was said. The recording is attached to it. The entry page shows the player first and the text under it. While recording, the Add panel shows a red dot and the time, a sound line, and the words as they are heard, one at a time, which fade out after a few seconds. One Pause button with its word takes the place of the format tools, and the Add button is Done (owner said, 2026-12-14). The live words come from whisper.cpp on the home server, sent in short pieces of a few seconds, so they lag the voice by about that much. Mock: Mocks/Voice audio (A1, A2), approved 2026-12-14.

## User

The owner, on any device that runs Hex, at any time.

## Constraints

- Local and free. Hex runs its speech model on the device. The app's voice runs whisper.cpp on the home server. The split runs on the home helper. No paid AI, and no audio leaves the owner's machines.
- The Hex script sends with the agent token to the journal add that the MCP `add` tool runs. It never holds a key of its own.
- The script is one small file, `ops/scripts/hex-to-brain.sh`. `setup.sh` walks the owner through adding it as a Hex output step.
- Hex, whisper.cpp and their models are the owner's own install, set up by `setup.sh`. The repo does not ship them.
- The home server keeps the app's recording next to its journal entry, in the brain folder, at `journal/audio/<entry file name>.<webm|ogg|m4a>` in the brain's git (owner said, 2026-12-14). The file is as small as the browser allows: Opus, mono, low bitrate, size over quality (owner said, 2026-12-14). A Hex dictation keeps no audio, because Hex sends only text.
- The mic shows only when voice is set up on the home server.
- With no signal, the app keeps the recording on the device and sends it later.

## Open questions

1. Is "brain" the right start word, or does the owner want a second Hex shortcut only for the brain? The pick: the start word, because it needs no Hex change.
