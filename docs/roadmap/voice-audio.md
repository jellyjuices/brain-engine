# Track VA: Voice audio

**Intent:** a spoken journal entry keeps its recording. The entry page plays it first, with the text under it. [voice.md](../intent/voice.md) aim 8. Spec: [voice-spec.md](../design/voice-spec.md) "Keep the recording". Mocks: Mocks/Voice audio A1 and A2, approved 2026-12-14. Place: decision 107.

**Done when:**

- A spoken entry added in the app has its recording at `journal/audio/<entry file name>.<ext>`, and its note has `audio:` in the frontmatter.
- The recording is the file the device made. No wav copy is kept.
- `GET /api/journal/audio` gives the recording of an entry. An entry with no recording gives 404.
- Delete of the entry moves it to the archive and keeps its recording, so Undo brings the entry back whole. `brain check` passes with recordings in the brain.
- While recording, the Add panel shows the sound line, the red dot and the time, with Pause and Done in place of the format tools (A1).
- Done makes the text, and the recording shows as a chip above the tools. Add saves both.
- Offline, the outbox keeps the recording and sends it after its entry.
- The entry page shows the player first and the text under it (A2).
- Old voice still works: typed entries, Hex entries and `/api/voice` give the same results as before.
- The `voice-audio` mock files are gone.

**Limits:** no new note kind. Find, Sort and the helper read the text only. A Hex dictation keeps no audio.

**Now:** VA1 to VA5 queued on Qwen 2026-12-14 (briefs `va*` in `~/.jelly/briefs/brain-engine/`). Land them from `jelly/staging`, then VA6.

| #     | Step                                                                                                                     | Size   | Needs           |
| ----- | ------------------------------------------------------------------------------------------------------------------------ | ------ | --------------- |
| VA1   | **Save and serve recordings**: `POST /api/journal/audio?client_id=` writes the file and `audio:`; `GET` gives it back    | Medium |                 |
| VA2   | **Recorder pause and levels**: `recorder.ts` gets pause, resume, a level and the type                                    | Small  |                 |
| VA3a  | **Sound line**: `SoundWave`, `useLevels` and `clock` in `components/voice-recorder/`                                     | Small  |                 |
| VA3b  | **Record parts**: `RecordArea` and `RecordTools` from the A1 mock, and every Voice audio word in `content/voice.ts`      | Medium | VA3a            |
| VA4a  | **Recording through the outbox**: kind `voice-audio`, `saveJournal` takes the recording, the offline voice item keeps it | Medium |                 |
| VA4b1 | **Voice keeps the recording**: `useVoice` pauses, gives levels, keeps the Blob; Add sends it                             | Medium | VA2, VA3a, VA4a |
| VA4b2 | **Record view in the Add panel**: the A1 view, Pause, Done, and the recording chip                                       | Medium | VA3b, VA4b1     |
| VA5   | **Player on the entry page**: `components/audio-player/`; a journal entry with `audio:` shows it before the text         | Medium | VA3b            |
| VA6   | **Delete the mocks**: remove `app/src/mocks/voice-audio*` and the data they alone use                                    | Small  | VA4b2, VA5      |

Owner task Z: say if recordings should live outside git. A move is one migrate step.
