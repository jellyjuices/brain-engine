# Track E: Engine upkeep

**Done when:**

- fallow lists no unused exports in `engine/`.
- No test is skipped, and no test has `if` or `for` in it.
- Goals, subgoals and decisions come from the API. The app never edits a goal note by hand.
- Intake asks "What is X?" only about a name: never about a common word or a feeling word. The second-mention offer and the `brain check` warning follow the same rule.
- No intent doc names a command that `brain` does not have.

| #   | Step                                                                                                                                                                                                                                          | Size  | Needs          |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | -------------- |
| E11 | The goal page pencil still opens the whole goal note in the note editor. Decide with U6                                                                                                                                                       | Small | U6             |
| E16 | A capitalised word that is not a subject, in the middle of a sentence or never written in lower case in the notes, still gets a question, an offer and a `brain check` warning. A list of such words in `me/settings.yaml`, read by `namesIn` | Small | owner choice I |
| E17 | **Flaky retry test.** `app/test/screens/unsynced/unsynced.test.tsx`, "Try again sends it again and it leaves the list", fails in the full suite under load and passes alone. Make it wait for the fetch, not the text | Small | none |
