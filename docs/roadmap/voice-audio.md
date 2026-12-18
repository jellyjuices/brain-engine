# Track VA: Voice audio

**Intent:** a spoken journal entry keeps its recording. The entry page plays it first, with the text under it. [voice.md](../intent/voice.md) aim 8. Spec: [voice-spec.md](../design/voice-spec.md) "Keep the recording". Mocks: Mocks/Voice audio A1 and A2, approved 2026-12-14. Place: the brain's git (decisions 107 and 109, owner said 2026-12-14). Format: small Opus (decision 110).

**Done when:**

- A spoken entry added in the app has its recording at `journal/audio/<entry file name>.<ext>`, and its note has `audio:` in the frontmatter.
- The recording is the file the device made: Opus, mono, 16 kb/s where the browser allows (`.webm`, `.ogg`, or `.m4a` on older Safari). No wav copy is kept.
- `GET /api/journal/audio` gives the recording of an entry. An entry with no recording gives 404.
- Delete of the entry moves it to the archive and keeps its recording, so Undo brings the entry back whole. `brain check` passes with recordings in the brain.
- While recording, the Add panel shows the red dot and the time, then a live wave from the mic that fills the space. One Pause button takes the place of the format tools, and the Add button is Done (A1).
- Done makes the text, and the recording shows as a chip above the tools. The main button then reads Save, and Save keeps both (owner said, 2026-12-15).
- Offline, the outbox keeps the recording and sends it after its entry.
- The entry page shows the player first and the text under it (A2).
- Old voice still works: typed entries, Hex entries and `/api/voice` give the same results as before.
- The `voice-audio` mock files are gone.

**Limits:** no new note kind. Find, Sort and the helper read the text only. A Hex dictation keeps no audio.

**Now:** VA1 to VA4b2b are on `main`: the recording routes, the pill wave and the A1 record view, built by Claude on Opus (owner said, 2026-12-15). `va5-entry-player` is in the Qwen queue. Then VA6.

| #   | Step                                                                                                             | Size   | Needs |
| --- | ---------------------------------------------------------------------------------------------------------------- | ------ | ----- |
| VA5 | **Player on the entry page**: `components/audio-player/`; a journal entry with `audio:` shows it before the text | Medium |       |
| VA6 | **Delete the mocks**: compare each built screen to its mock, then remove `app/src/mocks/voice-audio*`            | Small  | VA5   |
