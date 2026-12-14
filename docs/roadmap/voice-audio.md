# Track VA: Voice audio

**Intent:** a spoken journal entry keeps its recording. The entry page plays it first, with the text under it. [voice.md](../intent/voice.md) aim 8. Spec: [voice-spec.md](../design/voice-spec.md) "Keep the recording". Mocks: Mocks/Voice audio A1 and A2, approved 2026-12-14. Place: decision 107.

**Done when:**

- A spoken entry added in the app has its recording at `journal/audio/<entry file name>.<ext>`, and its note has `audio:` in the frontmatter.
- The recording is the file the device made. No wav copy is kept.
- `GET /api/journal/audio` gives the recording of an entry. An entry with no recording gives 404.
- Delete of the entry deletes its recording. Undo brings both back. `brain check` passes with recordings in the brain.
- While recording, the Add panel shows the sound line, the red dot and the time, with Pause and Done in place of the format tools (A1).
- Done makes the text, and the recording shows as a chip above the tools. Add saves both.
- Offline, the outbox keeps the recording and sends it after its entry.
- The entry page shows the player first and the text under it (A2).
- Old voice still works: typed entries, Hex entries and `/api/voice` give the same results as before.
- The `voice-audio` mock files are gone.

**Limits:** no new note kind. Find, Sort and the helper read the text only. A Hex dictation keeps no audio.

**Now:** VA1 and VA3 to Qwen. VA2 after VA1.

| #   | Step                                                                                                                         | Size   | Needs    |
| --- | ---------------------------------------------------------------------------------------------------------------------------- | ------ | -------- |
| VA1 | **Save and serve recordings**: `POST /api/journal/audio?client_id=` writes the file and `audio:`; `GET` gives it back        | Medium |          |
| VA2 | **Delete keeps them together**: delete removes the recording, undo brings it back, `brain check` passes                      | Small  | VA1      |
| VA3 | **Recorder parts**: move the A1 mock parts to `components/voice-recorder/`; `recorder.ts` gets pause, resume and levels      | Medium |          |
| VA4 | **Record in the Add panel**: A1 view, Done makes the text and the chip, Add sends the recording through the outbox           | Medium | VA1, VA3 |
| VA5 | **Player on the entry page**: move the A2 player to `components/audio-player/`; a journal entry with `audio:` shows it first | Medium | VA1      |
| VA6 | **Delete the mocks**: remove `app/src/mocks/voice-audio*` and the data they alone use                                        | Small  | VA4, VA5 |

Owner task Z: say if recordings should live outside git. A move is one migrate step.
