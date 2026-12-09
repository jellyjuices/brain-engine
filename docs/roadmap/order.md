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

| #   | Step                                                                                                                                                                                                                                                    | Size   | Needs |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ----- |
| O5  | App sheet, as mock `Mocks/Priority` A1. `todo-priority-step.tsx`, a row in `todo-menu.tsx`, a `priority` Step in `todo-sheet.tsx`, a `priority` Decision in `local-edit.ts`, and the queued write in `writes.ts`. Words go in `app/src/content/todo.ts` | Medium | O3    |
| O6  | App row. Add a real `priority` prop to `TodoRowMeta` and show the mark (the mock places it through a portal). Check the offline order matches the server                                                                                                | Small  | none  |
| O7  | Add. `/api/inbox` and `/api/add` take `priority` and write it with `newTodoLine`. The Add panel gets the owner's pick, mock `Mocks/Priority in Add` B1: a button opens a drawer, the pick shows as a chip                                               | Medium | O1    |
