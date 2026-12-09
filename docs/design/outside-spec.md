# Outside links in the app (X6)

Built from the mock `Mocks/Outside` A1, B1, C1 and D1. The owner picked A1 on 2026-12-09.

The tool of a link comes from `outsideLinks()` in `engine/shared/outside.ts`. A line uses its first outside link. The read state comes from the line's `pull` job in `GET /api/jobs`, matched by `url`.

| State of the pull job          | Read state       |
| ------------------------------ | ---------------- |
| `reason` is "Not read"         | needs a key      |
| `done` with `finished`         | read on that day |
| none, waiting, working, failed | not read yet     |

## A to-do line (A1, B1)

- Where: every `TodoRefRow` that is not done (To-dos, Today, a note page, a goal).
- Shows, in the link-back slot with the down-right arrow: "From Figma". When the tool needs a key: "From Slack · Needs a Slack key to read".
- A plain web link shows nothing extra. A line with no link does not ask for jobs.

## The line's sheet (C1)

- Where: the to-do sheet menu, as a group right after Done.
- Rows: "Open in Figma". When the link was read: "Refresh · Dec 2" (the read day, `niceDate()`).
- Tap Open: the link opens in a new tab and the sheet closes.
- Tap Refresh: the sheet closes, `POST /api/jobs/retry` with the pull job id, then the toast "Refreshing “<link title>”". On an error, the error toast and no Refreshing toast.

## A subject page (D1)

- Where: the note page of a subject, after the body, before "Linked from".
- Group "Outside links" with a count. One row per outside link in the subject's lines: the tool icon, the link title, and "Figma · Dec 2", "Slack · Needs a key" or the tool name alone.
- Tap a row: a sheet with the link title, the same line under it, and the same Open and Refresh rows.
