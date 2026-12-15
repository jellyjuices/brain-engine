# Track VA: Voice audio

**Intent:** a spoken journal entry keeps its recording. The entry page plays it first, with the text under it. [voice.md](../intent/voice.md) aim 8. Spec: [voice-spec.md](../design/voice-spec.md) "Keep the recording". Mocks: Mocks/Voice audio A1 and A2, approved 2026-12-14. Place: the brain's git (decisions 107 and 109, owner said 2026-12-14). Format: small Opus (decision 110).

**Done when:**

- A spoken entry added in the app has its recording at `journal/audio/<entry file name>.<ext>`, and its note has `audio:` in the frontmatter.
- The recording is the file the device made: Opus, mono, 16 kb/s where the browser allows (`.webm`, `.ogg`, or `.m4a` on older Safari). No wav copy is kept.
- `GET /api/journal/audio` gives the recording of an entry. An entry with no recording gives 404.
- Delete of the entry moves it to the archive and keeps its recording, so Undo brings the entry back whole. `brain check` passes with recordings in the brain.
- While recording, the Add panel shows the red dot and the time, then a live wave from the mic that fills the space. One Pause button takes the place of the format tools, and the Add button is Done (A1).
- Done makes the text, and the recording shows as a chip above the tools. Add saves both.
- Offline, the outbox keeps the recording and sends it after its entry.
- The entry page shows the player first and the text under it (A2).
- Old voice still works: typed entries, Hex entries and `/api/voice` give the same results as before.
- The `voice-audio` mock files are gone.

**Limits:** no new note kind. Find, Sort and the helper read the text only. A Hex dictation keeps no audio.

**Now:** VA2 and VA4a are on `staging`. The wave is now a pill wave (mock updated 2026-12-14). A Claude builder (Opus) builds VA3a, VA3b, VA4b1, VA4b2a and VA4b2b now on `claude/va-pill-wave` (owner said, 2026-12-15). VA1 is `va1-fix` on Qwen. VA5 is briefed (`va5-entry-player`) and goes to Qwen after VA3b lands. Land them on `staging`, compare each screen to its mock, then VA6.

| #      | Step                                                                                                                    | Size   | Needs       |
| ------ | ----------------------------------------------------------------------------------------------------------------------- | ------ | ----------- |
| VA1    | **Save and serve recordings**: `POST /api/journal/audio?client_id=` writes the file and `audio:`; `GET` gives it back   | Medium |             |
| VA3a   | **Pill wave**: `SoundWave` pills, `useLevels` and `clock` in `components/voice-recorder/`; `recorder.ts` gets `swing()` | Small  |             |
| VA3b   | **Record parts**: `RecordArea` and `RecordTools` from the A1 mock, and every Voice audio word in `content/voice.ts`     | Medium | VA3a        |
| VA4b1  | **Voice keeps the recording**: `useVoice` pauses, gives levels, keeps the Blob; Add sends it                            | Medium | VA3a        |
| VA4b2a | **Record view in the Add panel**: the A1 record area, Pause and Continue, and the recording chip with delete            | Medium | VA3b, VA4b1 |
| VA4b2b | **Add is Done**: while recording, the Add button reads Done; Done stops, makes the text and shows the chip              | Medium | VA4b2a      |
| VA5    | **Player on the entry page**: `components/audio-player/`; a journal entry with `audio:` shows it before the text        | Medium | VA3b        |
| VA6    | **Delete the mocks**: compare each built screen to its mock, then remove `app/src/mocks/voice-audio*`                   | Small  | VA4b2b, VA5 |
