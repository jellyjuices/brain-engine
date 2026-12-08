# Track W: Voice

**Intent:** the owner speaks, and the words reach the brain as a journal entry for the helper to split. Two ways in: Hex on a desktop device, and a mic button in the app on any device. See [voice.md](../intent/voice.md).

## Part 1: Hex

**Done when:**

- `ops/scripts/hex-to-brain.sh` reads one dictation on stdin. If it starts with "brain" (any case, with or without a comma), it sends the rest to `brain serve` as a journal add, and prints nothing for Hex to paste. Any other text passes through unchanged.
- It sends with the agent token from `~/.config/brain/agent-token` (`BRAIN_AGENT_TOKEN_FILE` overrides), to `POST /api/add` with `kind: "journal"`, the same route the MCP `add` tool runs. The server address comes from `BRAIN_URL`, default `http://127.0.0.1:8787`.
- If `brain serve` is not reachable, it keeps the text in a queue file on the device and sends it on the next run. Nothing is lost and nothing is sent twice (`client_id` from a hash of the text and time).
- `setup.sh` walks the owner through the Hex step: it shows the exact line to paste into Hex, sets `BRAIN_URL` (the door address on a device that is not the home server), and sends one test entry.
- A test feeds the script a "brain" line and a plain line against a fake server.

**Limits:**

- Hex and its speech model are the owner's install. The repo does not ship them.
- No new route. The script uses the journal add that exists.

## Part 2: Voice in the app

**Done when:**

- The Add panel has a mic button. The owner taps it, speaks, and taps again. The words become a journal entry, the same as a "brain" dictation from Hex.
- Speech to text runs on the home server with whisper.cpp (open source, the Whisper model, runs on the home server's GPU). The audio never leaves the owner's own machines.
- `POST /api/voice` takes the audio, runs whisper.cpp, and returns the text. The app shows the text so the owner can fix it before the add.
- On a device that is offline, the app keeps the audio and sends it when it is back online.
- When whisper.cpp is not set up, the mic button does not show.

**Limits:**

- whisper.cpp and its model are an optional install in `setup.sh`, like the helper's model. The repo does not ship the model.
- One small model by default (`base.en` or `small.en`); the owner can pick another in setup.
- Audio files are deleted after the text is made. Only the text is kept.

| #   | Step                                                                                                                                                          | Size   | Needs        |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------------ |
| W1  | `ops/scripts/hex-to-brain.sh` with the start-word check, the journal add, the offline queue and its test                                                      | Small  | none         |
| W2  | `setup.sh` Hex part: shows the line to paste into Hex, sets `BRAIN_URL`, sends one test entry                                                                 | Small  | W1, M3       |
| W3  | `setup.sh` optional whisper part: installs whisper.cpp and one model, writes its paths to `~/.config/brain/env`. Dry run first                                | Small  | none         |
| W4  | `engine/src/voice/transcribe.ts`: `transcribe(audioPath)` runs whisper.cpp and returns the text. `voiceReady()` says if it is set up. Test with a fake binary | Small  | W3           |
| W5  | Route `POST /api/voice` (audio body, size cap, owner and agent tokens) returns `{ text }`. `GET /api/health` says `voice: true` when ready. MCP: `mcp: false` | Medium | W4           |
| W6  | `design-mock`: the mic button in the Add panel, recording, working and fix-the-text states                                                                    | Small  | owner checks |
| W7  | App: build the mic from the approved mock. `MediaRecorder`, send to `/api/voice`, keep the audio offline and send it later                                    | Medium | W5, W6       |
