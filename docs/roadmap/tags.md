# Track T: Tags

**Intent:** light labels across the brain. See [tags.md](../intent/tags.md).

**Done when:**

- A to-do, a note, a person, a place or a thing can carry many tags, stored as `#word` in its text.
- A tag has no page and no note.
- The owner adds and removes tags in one sheet: picked tags first with no search, search order while typing, and "Add <words> as a tag" last. The write is logged and has Undo.
- Adding or removing a tag never moves a line.
- A tag picked at add only labels the add. It does not pick where it is filed.
- Find shows everything that names a tag.

**Now:** the reader is `@shared/tags`. `POST /api/tags` (`{ path, line?, add?, remove? }`) tags a line or a note, logged and undoable. `GET /api/tags` lists tags with counts. The app has `TagPicker` and `tag-order.ts`. Find shows tag results for a `#word` search (`lib/notes/tag-find.ts`, `screens/find/tag-results.tsx`).

| # | Step | Size | Needs |
| --- | --- | --- | --- |
| T2 | App: "Manage tags" on the to-do sheet and the long-press menu (T2a), and on a note page (T2b), with `TagPicker`. T2b mock approved: the pencil becomes an Options menu (Edit, Add note, Manage tags, Delete), the bottom buttons go, and tag chips sit in the hero and open Find with the tag typed | Medium | T2b after T2a lands |

T2a state (2026-12-04): the Qwen run stopped with an error after 211 min. Its work is not committed, in worktree `../brain-engine-worktrees/t2a-todo-manage-tags` (branch `agent/t2a-todo-manage-tags`). Typecheck fails on one line: `todo-tags-step.tsx` imports `TodoStepProps`, which `todo-sheet.tsx` does not export. Lint and the tests were not run clean after that. Next: a finish brief for that worktree, then review and land. Before landing, delete the untracked stub `app/src/components/todo-sheet/todo-tags-step.tsx` in the main checkout. The T2b brief follows the approved mock in `app/src/mocks/note-tags.stories.tsx`; delete the mock when T2b lands.
| T4 | Old tags (frontmatter `tags:`, tags picked at add): read as tags, or rewrite once with `brain migrate` | Small | owner yes |
