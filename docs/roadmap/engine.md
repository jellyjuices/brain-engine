# Track E: Engine upkeep

**Done when:**

- fallow lists no unused exports in `engine/`.
- No test is skipped, and no test has `if` or `for` in it.
- Goals, subgoals and decisions come from the API. The app never edits a goal note by hand.
- Intake asks "What is X?" only about a name: never about a common word or a feeling word. The second-mention offer and the `brain check` warning follow the same rule.
- No intent doc names a command that `brain` does not have.

| #   | Step                                                                                                                                                                                                                                                                                                                                                                                                           | Size  | Needs          |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | -------------- |
| E11 | The goal page pencil still opens the whole goal note in the note editor. Decide with U6                                                                                                                                                                                                                                                                                                                        | Small | U6             |
| E16 | A capitalised word that is not a subject, in the middle of a sentence or never written in lower case in the notes, still gets a question, an offer and a `brain check` warning. A list of such words in `me/settings.yaml`, read by `namesIn`                                                                                                                                                                  | Small | owner choice I |
| E17 | **Flaky tests.** Two app tests fail in the full suite under load and pass alone: `app/test/screens/unsynced/unsynced.test.tsx` ("Try again sends it again and it leaves the list") and `app/test/screens/note/note-edit-autosave.test.tsx` ("opens with the edit kept on the phone", and on 2026-12-11 "Done leaves the editor"). Make each wait for the fetch or the saved state, not the text. To send again | Small | none           |
| E18 | **Health findings.** `npm run health` fails on 4 new findings: unused export `TRACKS` (`engine/src/intake/lenses.ts:129`, delete it if N3 does not use it), export `fenced` in both `engine/src/helper/subjects.ts` and `engine/test/helper-fake.ts`, and the complexity of `server` (`engine/test/helper-fake.ts:38`) and `exampleOf` (`engine/src/helper/shape.ts:11`). Brief it after the Qwen night lands  | Small | the Qwen night |
