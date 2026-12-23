# Spec: Goals

How the new goals are saved, and how they behave. Intent: [goals.md](../intent/goals.md). Steps: [goals.md](../roadmap/goals.md). The owner approved the mock G1 and the save format on 2026-12-22.

This file holds the save format. Step GO1 adds the screens from the mock, in a "Screens" part.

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
- Delete uses the delete that every note has. Its words on screen are the same too.

### Order

- `order` is the owner's own order. It wins.
- With no `order`: the closest `when` date first. Then the goal with the latest tick on a target, a row or a to-do.
- A `when` in words, such as "in the summer", shows as it is and counts as no date.

### History

- The history is each ticked target and row, plus each dated line in `# Wins`. The newest is first, in groups by year.
- A row reads "Squat: 275 lb × 8". Ticked to-dos are not in the history, because a to-do that repeats would fill it.

## The swap

The owner is the only user, and pushes only when the whole track is done. So the new form replaces the old one in one go. No code reads the old form after step GO18.

`brain migrate goals` changes each old goal once. It shows the changes first, and `--write` applies them.

| Old              | New                                                           |
| ---------------- | ------------------------------------------------------------- |
| `parent: <goal>` | A Related to line on the goal that was the subgoal            |
| `status: later`  | `status: archived`, because a stop with no date is an archive |
| A target line    | No change. It is a target with no rows                        |
| A date in words  | A date when the When parser can read it. Else no change       |

It loses no line, and a second run changes nothing.

## Suggest a goal

- **On a new to-do:** the suggestions in the add panel include goals, next to subjects and tags. They use the same guess code. A tap links the to-do to the goal with `· toward`. It does not change where the to-do is saved.
- **In a journal entry:** the helper gets the active goals with their open targets and rows. A to-do it finds can point to a goal, and the check screen shows the goal.
- Paused, done and archived goals are never suggested.
- Nothing links itself. The owner taps.
