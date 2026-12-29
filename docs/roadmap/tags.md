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

| #   | Step                                                                                                                                                                                                    | Size  | Needs |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ----- |
| T4  | Old tags (frontmatter `tags:`, tags picked at add): `brain migrate tags` rewrites them to `#word` once (owner, 2026-12-29). A dry run by default, `--write` to change, and a second run changes nothing | Small | none  |
