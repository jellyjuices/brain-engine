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
2. Each line under a goal shows its own progress, in the way that fits its kind. For example "3 of 12 books", or the number now next to the number to hit.
3. When the owner hits something, they confirm it, cross it off and celebrate. Then they can set the next mark.
4. In free time, the owner sees a look across their goals, with quick actions that move any goal forward. They can put a quick action into their day.
5. When the owner works on related things, the goal is there with them.
6. A goal can start as one vague line. The owner fills it out over time.
7. A goal keeps its history: what the owner hit, with dates. The history is out of the way of the active lines.
8. A goal can link to a person. What the owner notes about that person for the goal can show there, for example "Benches 340 lb".
9. A goal shows its related decisions, people, groups, topics, projects and notes.
10. When the owner adds a to-do, the brain suggests a goal from its subject.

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
- The kinds of line to support are in the scope doc: a step-up number, a moving number, a number with a condition, a thing to see, a one-time act, a period, and a thing that must not happen. A count to a total and a rate over a period also count.
- A period is a look back at its end. It is not a strict count.
- No streaks. A miss never resets a line.
- One line can sit under two goals.
- To cross off a line and to set the next mark are two acts.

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

### Pushes

- No push for a goal that is part of who the owner is.
- A nudge can help for a goal with a set date or a set repeat time.

### Rules that stay

- Goals are a tab of their own. A goal page has its own layout.
- A goal belongs to 1 or more life areas. Its colour is the mix of their key colours.
- Today holds real dates only. A goal is not a row on Today. A quick action that the owner puts into their day is, because it gets a date.
- No live data feeds. An import now and then can suggest a hit, with the owner's yes.
- A helper may suggest goals from the Future lens. The owner approves each one.
- Type **Goal** in `goals/`, one note per goal. Goals that exist today must still work.

## Not built yet

This file is the intent. The app still shows the old goals: one percent, targets, subgoals, and the states active, later and done. The new experience is step U6 in [screens.md](../roadmap/screens.md). The note format is part of that step. The goal suggestion on a new to-do (aim 10) has no roadmap step.
