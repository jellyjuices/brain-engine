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
