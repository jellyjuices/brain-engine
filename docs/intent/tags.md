# Intent: Tags

**Intent:** light labels that cut across the brain. Anything can carry many tags, and a tag is never a place of its own.

## Problem

- One line or note is often about several things at once, like "health" and "money".
- Today a tag works like a subject: it decides where a line is filed, so a line can hold only one.
- A label should not need its own page, set-up or upkeep.

## Aims

1. A to-do, a note, a person, a place or a thing can carry many tags.
2. A tag has no page and no note. It exists while something names it.
3. The owner adds or removes tags in one sheet: picked tags first, a search, and "Add <words> as a tag" at the end.
4. Find can show everything that names a tag.
5. Adding or removing a tag never moves a line. Move is its own action.

## User

The owner, when they file or look back at something that belongs to more than one part of life.

## Constraints

- Tags are many to many. One write adds or removes tags, is logged and can be undone.
- A tag is a short lower-case word or slug. The owner's words are kept as typed for show.
- A tag is not a subject and not an area. It never decides where a line lives.
- No tag pages, no tag notes, no tag set-up.
- `#` plus a hex colour with a digit, like `#a1b2c3`, is not a tag.
- A tag is stored as a `#word` in the text of a line or a note. The owner can add one by typing it. The tag sheet writes the same `#word`. (Owner, 2026-11-28.) Typing `#Beans` in Add or any editor makes the tag `beans` when no tag matches yet, and every place reads `#word` with the same shared rule (owner said, 2026-12-15). When no tag matches the typed word, the list that opens on `#` offers the new tag first.
- At add, a tag only labels the add. Where it lives comes from the subject, a person, or the sort in Inbox. (Owner, 2026-11-28.)

## Open questions

1. The tags already stored today in other forms (a `tags:` list in a note's frontmatter, or a tag picked at add): read them as tags too, or rewrite them to `#word` once with `brain migrate`.
