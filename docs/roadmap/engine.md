# Track E: Engine upkeep

**Done when:**

- fallow lists no unused exports in `engine/`.
- No test is skipped, and no test has `if` or `for` in it.
- Goals and decisions come from the API. The app never edits a goal note by hand.
- Intake asks "What is X?" only about a name: never about a common word or a feeling word. The second-mention offer and the `brain check` warning follow the same rule.
- No intent doc names a command that `brain` does not have.
- Each parser that the app and the engine both need lives once in `engine/shared`: links, relation lines, to-do lists, card parts, When words, typed dates and @names (owner said, 2026-12-15).

**Now:** no open step. Every "Done when" line is true (E31 closed on 2026-12-29). The app flows live in `app/src/lib/flows/<subject>/` (E30, owner, 2026-12-28). This file stays as the place for new upkeep steps: the `tidy` and `build-ui` skills add them here.

**App bundle and push gate (on `main` in 0.177.0, 2026-12-30, owner yes).** `npm run icons` builds `app/src/components/icons/phosphor/` with only the icon weights the app draws (462 of 954). The three app chunks went from 1457 kB to 1207 kB. The service worker leaves the search-by-meaning library (565 kB) out of its first cache and keeps it on first use. An app test or hook has 20 seconds, so a loaded machine does not stop a push. Two ideas are not steps yet, because the owner has not asked for them: load Settings, Setup and Intake as their own chunks, and take radix out (only `toast.tsx` and `sheet.tsx` import it).

| #    | Step                  | Size | Needs |
| ---- | --------------------- | ---- | ----- |
| none | No open upkeep steps. |      |       |
