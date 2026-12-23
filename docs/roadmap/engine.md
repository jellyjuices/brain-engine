# Track E: Engine upkeep

**Done when:**

- fallow lists no unused exports in `engine/`.
- No test is skipped, and no test has `if` or `for` in it.
- Goals and decisions come from the API. The app never edits a goal note by hand.
- Intake asks "What is X?" only about a name: never about a common word or a feeling word. The second-mention offer and the `brain check` warning follow the same rule.
- No intent doc names a command that `brain` does not have.
- Each parser that the app and the engine both need lives once in `engine/shared`: links, relation lines, to-do lists, card parts, When words, typed dates and @names (owner said, 2026-12-15).

| #   | Step                                                                                                                                                                                                                                                                                                                                                                                          | Size   | Needs     |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | --------- |
| E27 | **Small shared helpers**: one `escapeRegex` (6 copies), `plainLine` for link words (5 copies), `inlineParts` also returns the text without date and @names (`todo-title.ts` copy)                                                                                                                                                                                                             | Small  | none      |
| E30 | **Decisions on Today with no network**: the home server's Today lists a decision with a "decide by" date (`decideByLoops`), and `computeToday` in `app/src/lib/notes/today.ts` does not. Share the reader in `engine/shared/todos` | Small | none |
| E16 | A capitalised word that is not a subject, in the middle of a sentence or never written in lower case in the notes, still gets a question, an offer and a `brain check` warning. A list of such words in the hidden brain file `.brain/never-subjects.txt`, one word per line, read by `namesIn`. No YAML in the brain's visible folders                                                       | Small  | none      |
| E19 | **Settings out of `me/`.** The owner wants no YAML in the brain's visible folders. Move `me/settings.yaml` (`track`, `tracks_done`, `SETTINGS_PATH` in `engine/src/intake/lenses.ts`) to the hidden `.brain/settings.json`. `brain migrate` moves an old brain's file. Update the starter intake skill, `stages.md` and `rules/lenses.md`                                                     | Medium | none      |
