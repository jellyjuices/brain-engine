# Intent: Goals

**Intent:** a goal keeps the owner's why in view, remembers what they hit, and holds all related work under one purpose.

The facts behind this file: [goals-problem-scope.md](../design/goals-problem-scope.md).

## Problem

- Big aims have no home, so small to-dos feel random.
- The owner has many real goals. To see all of them at one time is too much.
- One percent for a whole goal misleads. "Read 12 books" says 0% until book 12, and the owner reads every night.
- All lines under a goal look the same, but they behave in different ways.
- A streak can break, and then the owner gets derailed.

## Aims

1. The why is easy to reach. It is in the owner's own words.
2. A goal holds targets. A target has a name and as many rows as the owner wants to add, each in free text. For example "Squat" with the rows "285 lb × 8" and "300 lb × 8".
3. When the owner reaches a row, they tick it. A toast shows a check in the colours of the goal, with Undo. No full screen opens. The row goes to the history. The owner can add more rows at any time.
4. In free time, the owner sees a look across their goals, with quick actions that move any goal forward. They can put a quick action into their day.
5. When the owner works on related things, the goal is there with them.
6. A goal can start as one vague line. The owner fills it out over time.
7. A goal keeps its history: what the owner hit, with dates. The history is out of the way of the active lines.
8. A goal can link to a person. What the owner notes about that person for the goal can show there, for example "Benches 340 lb".
9. A goal shows its related decisions, people, groups, topics, projects and notes.
10. When the owner adds a to-do, the brain suggests a goal, next to subjects and tags. It does the same for a to-do it finds in a journal entry.

## User

The owner, at one of four moments: they feel down, they work on related things, they have free time, or they hit something.

## Constraints

### What a goal is

- A goal is the result the owner wants. A project is the work that gets them there. "Move to a new city" is a goal, and a project can sit under it.
- A goal can end on an event or on a feeling, or it can never end. The owner may not know which on the day they write it.
- The owner says when a goal is done. The brain never decides it.
- Goals are not split into active and passive. That split describes tasks.

### Progress

- A goal has no percent and no bar for the whole goal.
- There is one kind of target. No special types, no special fields such as weight and reps, and no fixed "now" and "next" boxes. The scope doc lists the cases that free text must cover.
- A target with no rows is one thing to tick.
- To change a target, the owner adds, changes or removes rows in one form.
- The history shows what happened and the date, in plain words. It has no labels for the type of entry.
- No streaks. A miss never resets a target.
- One target can sit under two goals.

### Ties between goals

- Three ties: **Related to**, **Blocked by** and **Blocking**.
- Blocked by and Blocking are the two sides of one tie. The owner sets one side, and the other goal shows the other side.
- Related to reads the same from both goals.
- These ties take the place of the parent goal and the subgoal.

### Order

- The default order: the closest date first, then the goal that moved last.
- The owner can order goals by hand. The owner's order always wins.

### How a goal stops

| Word    | Meaning                                       | How it comes back                            |
| ------- | --------------------------------------------- | -------------------------------------------- |
| Pause   | The owner expects to come back, on a set date | It is active again on that date, with no tap |
| Done    | The owner reached it                          | It stays as a record                         |
| Archive | A stop with no end in view                    | The owner brings it back                     |
| Delete  | Gone for good                                 | It does not                                  |

- Paused, done and archived goals are out of the way of the active goals.
- To stop a goal is not a failure. The words on screen never say that it is.

### To-dos of a goal

- A to-do of a goal uses the same row part as every other to-do: the same swipes, and the same menu on a long press or a right click.
- A swipe right puts the to-do into today. It shows a calendar and the word "Today". The row has no extra button.

### Pushes

- No push for a goal that is part of who the owner is.
- A nudge can help for a goal with a set date or a set repeat time.

### Rules that stay

- Goals are a tab of their own. A goal page has its own layout.
- A goal belongs to 1 or more life areas. Its colour is the mix of their key colours.
- Today holds real dates only. A goal is not a row on Today. A quick action that the owner puts into their day is, because it gets a date.
- No live data feeds. An import now and then can suggest a hit, with the owner's yes.
- The brain suggests active goals only. Nothing links itself.
- A helper may suggest goals from the Future lens. The owner approves each one.
- Type **Goal** in `goals/`, one note per goal. One migration changes the old goals to the new form, and no line is lost.

## Not built yet

This file is the intent. The app still shows the old goals: one percent, targets, subgoals, and the states active, later and done. The new goals are track GO in [goals.md](../roadmap/goals.md). The save format is in [goals-spec.md](../design/goals-spec.md). "One target can sit under two goals" is later (V5 in the [roadmap](../roadmap.md)).
