# Track E: Engine upkeep

**Done when:**

- fallow lists no unused exports in `engine/`.
- No test is skipped, and no test has `if` or `for` in it.
- Goals, subgoals and decisions come from the API. The app never edits a goal note by hand.
- Intake asks "What is X?" only about a name: never about a common word or a feeling word. The second-mention offer and the `brain check` warning follow the same rule.
- No intent doc names a command that `brain` does not have.

| #   | Step                                                                                                                                                                                                                                                                                                                                                                                                           | Size   | Needs          |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | -------------- |
| E11 | The goal page pencil still opens the whole goal note in the note editor. Decide with U6                                                                                                                                                                                                                                                                                                                        | Small  | U6             |
| E16 | A capitalised word that is not a subject, in the middle of a sentence or never written in lower case in the notes, still gets a question, an offer and a `brain check` warning. A list of such words in the hidden brain file `.brain/never-subjects.txt`, one word per line, read by `namesIn`. No YAML in the brain's visible folders                                                                        | Small  | none           |
| E17 | **Flaky tests.** Two app tests fail in the full suite under load and pass alone: `app/test/screens/unsynced/unsynced.test.tsx` ("Try again sends it again and it leaves the list") and `app/test/screens/note/note-edit-autosave.test.tsx` ("opens with the edit kept on the phone", and on 2026-12-11 "Done leaves the editor"). Make each wait for the fetch or the saved state, not the text. To send again | Small  | none           |
| E19 | **Settings out of `me/`.** The owner wants no YAML in the brain's visible folders. Move `me/settings.yaml` (`track`, `tracks_done`, `SETTINGS_PATH` in `engine/src/intake/lenses.ts`) to the hidden `.brain/settings.json`. `brain migrate` moves an old brain's file. Update the starter intake skill, `stages.md` and `rules/lenses.md`                                                                      | Medium | N3 to N7b      |
