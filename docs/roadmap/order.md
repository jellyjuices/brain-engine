# Track O: To-do order

**Intent:** the owner gives a to-do a priority, and lists sort by it as well as by date. See [to-dos.md](../intent/to-dos.md) and [README](../intent/README.md) constraints 5 and 6.

**Done when:**

- A line can carry `· priority high` or `· priority low`. A line with no token is normal, and an old line reads and writes back unchanged.
- A line with a priority value the reader does not know (`· priority 5`) is kept as it is.
- On Today and Soon, the date still decides the group. Priority works inside each date group: High first, then normal, then Low.
- On No date, On hold, By goal and All, High comes first, then normal, then Low, then by date, then by words.
- A to-do with no date never shows on Today, whatever its priority.
- A subject page keeps the note's order.
- The to-do sheet has a Priority row with High, Normal and Low. The write is logged, has Undo, and queues offline.
- A row shows a mark for High and for Low, and none for normal. Colour sits on the shape, never on words.
- The Add panel can set a priority on a to-do.
- An agent can set a priority through `edit_todo`.
- Every screen word for this is "priority", "High" or "Low".

**Limits:** no AI. One write logs one entry. Old lines are never migrated. Design tokens only. Owner words only.

**Now:** every list sorts with `byDue` in `engine/shared/todos/views.ts`. It runs in `todosRoute` (`engine/src/interface/routes/reads.ts`), `localView` (`app/src/lib/notes/todo-views.ts`) and the goal steps (`engine/src/reports/goals.ts`). `dayList` has its own sort. A token the reader does not know stays in the line as raw text, so an older app keeps a `· priority` token safe.

| # | Step | Size | Needs |
| --- | --- | --- | --- |
| O1 | Format. Add `priority` (`high` or `low`) to `VALUE_KEYS` and `VALID` in `engine/shared/line/tokens.ts`. Add `priority` to `TodoFields`, `VALUE_SETTERS` and `RANKED` (after `due`) in `fields.ts`. Add golden cases and a test for an old line | Medium | none. Built on `jelly/o1-priority-token`, waits for merge |
| O2 | Order. Add `todoOrder(view, now)` to `views.ts`: Today puts overdue first, then priority, then date, then words. Soon sorts by date, then priority. The rest sort by priority, then date, then words. Use it in `todosRoute`, `localView`, `goals.ts` and `dayList`. Test that a High to-do with no date is not on Today | Medium | O1 |
| O3 | Route. `priorityTodo(root, ref, level)` in a new `engine/src/todos/priority.ts`. `POST /api/edit-todo` takes `priority` (`high`, `normal`, `low`), the way it takes `toward`. Use `changeFiles` so it logs and undoes. Update the route summary in `table.ts` and its test | Medium | O1 |
| O4 | Mock with `design-mock`: the Priority step in the to-do sheet, the row mark, and the choice in the Add panel | Small | owner approves |
| O5 | App sheet. `todo-priority-step.tsx`, a row in `todo-menu.tsx`, a `priority` Step in `todo-sheet.tsx`, a `priority` Decision in `local-edit.ts`, and the queued write in `writes.ts`. Words go in `app/src/content/todo.ts` | Medium | O3, O4 |
| O6 | App row. Show the mark in `todo-row-meta.tsx`. Check the offline order matches the server | Small | O2, O4 |
| O7 | Add. `/api/inbox` and `/api/add` take `priority` and write it with `newTodoLine`. The Add panel gets the approved choice | Medium | O1, O4 |
