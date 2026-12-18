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

| #   | Step                                                                                                                                            | Size  | Needs          |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ----- | -------------- |
| T5  | **#word makes a tag**: the tag drawer offers a new tag first when none matches; the tag query and `pullTags` use the shared `@shared/tags` rule | Small | none           |
| T4  | Old tags (frontmatter `tags:`, tags picked at add): read as tags, or rewrite once with `brain migrate`                                          | Small | owner choice C |
