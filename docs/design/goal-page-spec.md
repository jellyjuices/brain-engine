# Goal page spec

One page per goal, at `/goal/<path>`. Every link to a goal opens it: the Goals list, Find, chips, links inside notes and a to-do's `toward`. `/note/<goal path>` replaces itself with it, so Back never loops. All data comes from `GET /api/goals/<path>`. A section with nothing in it does not draw, heading and all.

## Goal page (`/goal/<path>`)

| Where | What the owner sees | Taps | Sent |
| --- | --- | --- | --- |
| Page header | "Goal" kicker, the title, a pencil. The corner glow is the goal's area colour, or the mix of 2 or more | Back arrow goes back, else to Goals. Pencil opens the note editor | Nothing |
| Under the title | One chip per life area, each with its colour dot | A chip opens the area | Nothing |
| Progress | Big percent, the bar in the area colour or mix, "N of M done", "+N this month". Hidden while a goal has no targets or to-dos | None | Nothing |
| Next step | The open to-do due soonest, else the first open target | Tick: as To-dos or Targets. Tap: its note if it lives elsewhere, else the to-do sheet | As below |
| About | The description | None | Nothing |
| Why | The `why` field, else the `# Why` text | None | Nothing |
| To-dos | Open to-dos toward the goal, with their subject when it lives elsewhere. "Add to-do" sits below, and shows alone when there are none | Tick: done, toast with Undo. Add to-do opens `/goal-todos/<path>` | `POST /api/done` |
| Targets | Each target, ticked and dated once crossed off | Tick: crossed off, toast "Done: <target>. It counts toward <goal>." with Undo | `POST /api/cross-off` |
| Subgoals | Title and bar, in the subgoal's own colours | Opens the subgoal | Nothing |
| Wins | Done targets and to-dos, newest first | A win from another note opens it | Nothing |
| Decisions, Projects, People, Groups, Topics, Related | One row per note, with its kind icon and role | Opens the note | Nothing |
| Notes | The `# Notes` text | Links open their note | Nothing |

## A note that relates to a goal

| Where | What the owner sees | Taps | Sent |
| --- | --- | --- | --- |
| Under the note's title | One chip per goal it links or that links it, with the goal's colour dots. The goal shows nowhere else on the page: not in the card, "Linked from" or the `# Goals` section | Opens the goal page | Nothing |

## Goals list

Each card: title, progress in the area colours, next step, subgoals, decisions. All from one `GET /api/goals`.

Words: section names are "Next step", "About", "Why", "To-dos", "Targets", "Subgoals", "Wins", "Decisions", "Projects", "People", "Groups", "Topics", "Related", "Notes".
