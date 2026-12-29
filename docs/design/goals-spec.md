# Spec: Goals

How the new goals are saved, and how they behave. Intent: [goals.md](../intent/goals.md). Steps: [goals.md](../roadmap/goals.md). The owner approved the mock G1 and the save format on 2026-12-22.

This file holds the save format, the API and, in "Screens", the screens from the mock G1.

## Save format

One note per goal in `goals/`. Plain text that the owner can read and edit by hand.

```markdown
---
type: Goal
title: Get jacked
why: I want to feel strong in my own skin.
when: 2027-07-01
status: paused
back: 2027-03-22
order: 2
areas: [fitness, health]
---

# Targets

- [ ] Squat
  - [x] 275 lb × 8 · done 2026-12-18
  - [ ] 285 lb × 8
- [ ] Wear the green linen shirt

# To-dos

- [ ] Buy a lifting belt

# Wins

- 2025-09-06 · First gym session with Theo

# People

- [Theo](../people/theo.md) · Benches 340 lb

# Related

- [Sleep well](sleep-well.md) · blocked by
- [Cook food I am proud of](cook.md)
```

### Targets and rows

- A target is a checklist line under `# Targets`. A row is a checklist line under its target, with 2 spaces before it. There is one level of rows.
- A target with no rows has its own circle. A target with rows has no circle. Only its rows do.
- A tick adds `· done <date>` to the line. The line stays in its place in the note.
- When the last open row is ticked, the target stays open with no open rows, and it shows its own circle.

### Ties

- `blocked by` is saved on the goal that is blocked, in `# Related`. The other goal shows it as Blocking. The engine works that out, and saves nothing there.
- A line with no word is Related to. Both goals show it.
- A line can have other words, such as `· helps with`. It is Related to, and both goals show the words after the title. The API gives them as `role`.
- When the owner sets Blocking, the engine writes the `blocked by` line on the other goal.

### Stops

| State    | Saved as                                 |
| -------- | ---------------------------------------- |
| Active   | `status: active`                         |
| Paused   | `status: paused` and `back: <date>`      |
| Done     | `status: done` and `stopped: <date>`     |
| Archived | `status: archived` and `stopped: <date>` |

- A paused goal with a `back` date of today or earlier reads as active. No job runs, and the note does not have to change. The list marks it "Back today" on that date.
- A pause with no date is refused.
- Delete uses the delete that every note has. Its words on screen are the same too. A deleted goal is in no list of goals.

### Order

- `order` is the owner's own order. It wins.
- With no `order`: the closest `when` date first. Then the goal with the latest tick on a target, a row or a to-do.
- A `when` in words, such as "in the summer", shows as it is and counts as no date.

### History

- The history is each ticked target and row, plus each dated line in `# Wins`. The newest is first, in groups by year.
- A row reads "Squat: 275 lb × 8". Ticked to-dos are not in the history, because a to-do that repeats would fill it.

## API

The types live in `engine/shared/todos/goals.ts`. The engine and the app both read them.

```ts
type GoalState = "active" | "paused" | "done" | "archived";
interface GoalRow {
  text: string;
  done: boolean;
  doneAt?: string;
}
interface GoalTarget extends GoalStep {
  rows: GoalRow[];
}
interface GoalHistoryEntry {
  date: string;
  text: string;
  kind: "target" | "row" | "win";
}
interface GoalTie {
  path: string;
  title: string;
  areas: string[];
  kind: "related" | "blockedBy" | "blocking";
  role?: string;
}
```

| Where                   | Fields                                                                                                                                                                                                                                                                      |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A goal in a list        | `state`, `back`, `stopped`, `backToday`, `when`, `next` (an open to-do with its `ref`, never a target), `description` (left out when the note has none), `order`, `lastTick` (the date of the latest tick)                                                                  |
| One goal (`GoalView`)   | The same, plus `targets: GoalTarget[]`, `history: GoalHistoryEntry[]` and `ties: GoalTie[]`. `toward` stays the list of to-dos. A person in `people` has their words in `role`                                                                                              |
| `GET /api/goals`        | `goals`: active goals in order. `stopped`: paused, done and archived goals, the last stopped first                                                                                                                                                                          |
| `POST /api/targets`     | `{ path, text, rows: { text, was? }[], was? }`. No `was`: a new target. With `was`: the words it has now. `rows` holds the open rows in order. An open row left out is removed. Ticked rows always stay. `{ path, was, remove: true }` deletes the target with all its rows |
| `POST /api/cross-off`   | `{ path, text, row? }`. Ticks the target, or one of its rows                                                                                                                                                                                                                |
| `POST /api/goal-ties`   | `{ path, to, kind }`, where `kind` is `related`, `blockedBy`, `blocking` or `none`. Two goals have one tie at most. A new one replaces it. `none` removes it                                                                                                                |
| `POST /api/goal-fields` | `status` with `back` for a pause. The engine writes and clears `back` and `stopped`                                                                                                                                                                                         |
| `POST /api/notes`       | A Goal needs a title only                                                                                                                                                                                                                                                   |

`state` is worked out: a paused goal with a `back` date of today or earlier is `active`. Each write gives an undo id, as every write does.

## The swap

The new form replaced the old one in one go. No code reads the old form, except `brain migrate goals`. `brain check` warns about a `parent` field that is left in a goal.

`brain migrate goals` changes each old goal once. It shows the changes first, and `--write` applies them.

| Old              | New                                                           |
| ---------------- | ------------------------------------------------------------- |
| `parent: <goal>` | A Related to line on the goal that was the subgoal            |
| `status: later`  | `status: archived`, because a stop with no date is an archive |
| A target line    | No change. It is a target with no rows                        |
| A date in words  | A date when the When parser can read it. Else no change       |

A done goal with no stop date gets the date of its latest tick, or today. It loses no line, and a second run changes nothing.

## Suggest a goal

- **On a new to-do:** the suggestions in the add panel include goals, next to subjects and tags. They use the same guess code. A tap links the to-do to the goal with `· toward`. It does not change where the to-do is saved.
- **In a journal entry:** the helper gets the active goals with their open targets and rows. A to-do it finds can point to a goal, and the check screen shows the goal.
- Paused, done and archived goals are never suggested.
- Nothing links itself. The owner taps.

## Screens

From the mock G1, which is built and removed. The words are in `app/src/content/goals.ts`. **Pick** marks what the mock did not show.

### All screens

- Every write goes through `saveFlow`. Its toast has Undo. Offline, it shows the queued toast, as today.
- A sheet is `openSheet` with `SheetHead` and `SheetActions`. A step inside a sheet has a back arrow to its menu.
- Loading, offline, error and missing: keep the `EmptyState` of today's `goals.tsx` and `goal.tsx`. Offline shows the kept copy when there is one.
- A date reads as `niceDate`, with the year when it is 12 months away or more. A `when` in words shows as it is.
- A to-do is `TodoRefRow` with `tickNow`, `showSubject={false}` and `done` when ticked. Swipe: "Today" and Delete. Tap: its menu. Add a `goalAreas` prop.

### Offline and lost answers

- A change that waits shows at once, on the goal page and in both lists of goals. A new name, date, life areas, stop, "Bring back", delete and order show in the lists. The goal goes to the list and the place that the home server gives it.
- `order` and `lastTick` come with each goal in the list, so the app sorts with the same code (`goalListsOf`).
- A waiting to-do, target or row shows in the words that the home server saves: "Friday: buy a belt" is "buy a belt" with a date, and "Bench · 3 sets" is "Bench - 3 sets". The app and the home server read the words with the same shared code (`splitPrefix`, `datedTodo`, `tidyText`).
- A to-do that starts with "note:" is saved as a note, so the goal page shows no to-do for it.
- When the home server refuses a change of a field, a target, a tick or a link, the app reads the goal once. When the goal already has the change, it counts as saved. Else it stays refused. For a tick, the date must be the day of the tick or later.
- A sheet with one field asks "Leave without saving?" before typed words are lost.

### Goals page

| Order, part                 | When hidden         | Tap, send, words                                                                                                              |
| --------------------------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `PageHeader` "Goals"        | never               | Secondary button "Add goal" opens the add goal sheet                                                                          |
| Goal ideas `Banner`         | no ideas            | "See" lists the ideas. "Make a goal" opens the add goal sheet with the words of the idea. A save hides the idea               |
| `EmptyState`                | has active goals    | "No goals yet", "Tap Add goal to start one."                                                                                  |
| "Next to-do for each goal"  | no goal has `next`  | To-do rows with the goal name and colours. First 4, then ghost button "Show 3 more" shows all                                 |
| "Your goals" rows           | no active goals     | `AreaSwatch` (goal shape; `general` if no areas), title, `description`. Right: "Back today" or the date. Tap opens the goal   |
| "Reorder" by the title      | fewer than 2 active | Rows go in a `ReorderList` and do not open. Button reads "Done". Sends `POST /api/goal-order` `{ paths }`, toast "Goal moved" |
| `ListRow` with archive icon | no stopped goals    | "Paused, done and archived", the count, chevron. Opens `/goals/stopped`                                                       |

### Stopped goals page

- `PageHeader` "Paused, done and archived" with back. Data: `stopped` from `GET /api/goals`.
- Sections "Paused", "Done", "Archived", in that order. An empty section is hidden.
- Each row is a goal row with no right date. Its second line: "Back on {day}", "Done on {day}" or "Archived on {day}". Tap opens the goal.

### Goal page

- `PageHeader`: title, goal colours, back to Goals. Kicker "By {day}", hidden when no `when` or when stopped. A `when` in words is the kicker as it is.
- Right: `IconButton` with three dots, "Options for {goal}". No pencil, no area chips, no rename on the title.
- Stopped goal only: the stop words and a small outlined button "Bring back". Sends `goal-fields` `status: active`. Toast "{goal} is active".
- Why: the text, as a button that opens the why sheet. No why: ghost button "Add a why". Hidden on a new goal.
- `ViewTabs` "Now", "Linked", "Timeline" (label "Goal views"). A tab change adds no step to Back.
- **New goal** (no why, no open target, no to-do): it shows 3 `ListRow`s, "Add a why", "Add a target" and "Add a to-do". A stopped one shows none. With no history and nothing in the Linked tab, there are no tabs.

Now tab, in order:

| Part           | When hidden                | Content                                                                                                              |
| -------------- | -------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| "Next to-do"   | no `next`, or stopped      | One to-do row for `next`                                                                                             |
| "Targets"      | no open target             | Target rows, then ghost button "Add a target"                                                                        |
| To-dos         | new goal                   | `toward` without the Next one, ticked ones too. Title "More to-dos" under a Next, else "To-dos". No title when empty |
| "Add a to-do"  | new goal                   | Ghost button under the to-dos                                                                                        |
| "Add a target" | has open targets or is new | Ghost button, last                                                                                                   |

Linked tab: `Panel` with a `SubjectCardSection` for each group that has lines. Order: People (name · their words), Blocked by, Blocking, Related to, then Projects, Decisions, Groups, Topics, Related. A tap on a title opens that goal or note. Nothing to show: small `EmptyState` "No links".

A person never shows as a to-do of a goal. The engine leaves a checklist line that only links to a person out of `toward`. "Call Theo" stays a to-do.

Old free text (**pick**): when a goal has a `description` or text under `# Notes`, the Linked tab shows it last, under "Notes". A tap opens today's `goalFieldSheet` for it. A goal with no such text shows nothing, and no button adds one.

Timeline tab: one section per year, newest first. `ListRow` with the entry text and its date on the right. Entries with no date come last, under "No date". No tap. Empty: "No timeline".

### Target row and tick

- A target with no open rows: a `Checkbox` and its name. With open rows: the name, then each open row with its own `Checkbox`. Ticked targets and rows do not show.
- Tap a name: "Change the target". Tap a circle: `POST /api/cross-off` `{ path, text, row? }`.
- Toast "Done" in the goal colours (`areas`, or `general`), detail "Squat: 285 lb × 8" or the target name. Undo puts it back. No sheet, no full screen.

### Sheets

| Sheet                                     | Content and words                                                                                                                                                                                             | Send and toast                                                                                                                            |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Add goal                                  | "Add a goal". `TextField` "Goal". Button "Add goal", off when empty                                                                                                                                           | `POST /api/notes` with the title. Opens the `path` it answers. No toast. When a goal has that name: "You already have this goal", no Undo |
| Why                                       | "Write the why". Multiline "Why", filled with the why. Button "Save why", off when empty                                                                                                                      | `goal-fields` `why`. Toast as today's field save                                                                                          |
| Add to-do                                 | "Add a to-do". `TextField` "To-do". Button "Add to-do"                                                                                                                                                        | The GO3 write into `# To-dos`. Toast "Added"                                                                                              |
| Target                                    | "Add a target" or "Change the target". "Name". "Row 1", "Row 2" (label hidden), each with an X "Remove row 1". Ghost "Add a row"; Enter adds one too and focuses it. "Save" off with no name. Empty rows drop | `POST /api/targets` `{ path, text, rows, was? }`. Toast "Added" or "Changed", detail "name · first row"                                   |
| Date                                      | "Set the date for {goal}". Chips "In 1 month", "In 3 months", "In 6 months". `Calendar` from today. Button "Pick a day", then "Set to {day}"                                                                  | `goal-fields` `when`. Toast "Set to {day}", detail the goal                                                                               |
| Pause                                     | "Pause {goal}". Same parts. Button "Pause until {day}"                                                                                                                                                        | `goal-fields` `status: paused`, `back`. Toast "Paused until {day}"                                                                        |
| Link                                      | "Link {goal} to a goal". Chips "Related to" (start), "Blocked by", "Blocking". Then the other goals, stopped ones too. A tap closes the sheet                                                                 | `POST /api/goal-ties` `{ path, to, kind }`. Toast is the tie word, detail the other goal                                                  |
| Delete a tie (**pick**: in the Link step) | A goal tied with the chosen word shows as a checked `ListRow`. A tap unticks it. A goal with another tie does not show                                                                                        | `goal-ties` `kind: none`. Toast "Deleted", detail the other goal                                                                          |
| Delete a target (**pick**)                | Danger button "Delete" in "Change the target"                                                                                                                                                                 | `POST /api/targets` `{ path, was, remove: true }`. Toast "Deleted" with Undo, detail the target name                                      |

### Options menu

`MenuGroups` under the goal title, in 3 groups. After Done, Pause and Archive the sheet closes and the page stays.

| Row                            | Shows when   | Does                                                                                                                   |
| ------------------------------ | ------------ | ---------------------------------------------------------------------------------------------------------------------- |
| "Edit"                         | always       | The edit page (`goal-edit.tsx`), at `/goal/<path>?edit=1`                                                              |
| "Add a why" or "Edit the why"  | always       | Why sheet                                                                                                              |
| "Name" (**pick**)              | always       | `oneFieldSheet()` for `title`                                                                                          |
| "Areas" (**pick**)             | always       | Step with `GoalAreas` and "Save". No area is fine. Sends `goal-fields` `areas`                                         |
| "Add a target"                 | always       | Target sheet                                                                                                           |
| "Set a date" / "Edit the date" | always       | Date step                                                                                                              |
| "Link to a goal"               | always       | Link step                                                                                                              |
| "Done"                         | active       | `status: done`. No confirm. Toast "Done", detail the goal                                                              |
| "Pause"                        | active       | Pause step                                                                                                             |
| "Archive" (danger)             | not archived | `status: archived`. No confirm. Toast "Archived", detail the goal                                                      |
| "Delete" (danger)              | always       | The delete of every note (`deleteNote` in `delete-note-flow.ts`): its sheet, words and toast. Then open the Goals page |
