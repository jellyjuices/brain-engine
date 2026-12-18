# Target or to-do (U8)

Research for roadmap step U8. The owner says targets and to-dos on a goal feel too alike. This doc says what each one is today, where they blur, why, and 3 ways forward. It changes no code.

## What each one is today

### Target

- The intent ([goals.md](../intent/goals.md), aim 2): a rung on a ladder, like "Bench 185 lb", then "Bench 205 lb". The owner crosses it off, with a date, when they hit it.
- Data: a checklist line under `# Targets` in the goal note. It uses the same line format as a to-do (`- [ ] text`).
- Parser: `targetsOf()` in `engine/src/reports/goals.ts` reads only `# Targets`. It keeps text, done, done date and due. It drops every other token.
- Routes: `POST /api/targets` (`addTargets`) and `POST /api/cross-off` (`crossOff`), in `engine/src/todos/goal-targets.ts`. Both are hidden from MCP.
- Where it shows: only on its goal page. Never on Today, never in the To-dos tab, never in a view.
- What the owner can do: add it and tick it. They cannot edit, move, date or delete it in the app.

### To-do

- The intent ([to-dos.md](../intent/to-dos.md)): a thing to do, with an optional date, people, subject and priority. Aim 7: it can point up to a goal.
- Data: a checklist line under `# To-dos` in any note. It points at a goal with the token `· toward [Goal](...)`.
- Parser: `loopsIn()` in `engine/src/todos/todos.ts`. The goal page reads them as `toward` steps.
- Where it shows: the To-dos tab, Today, Soon, By goal, its subject page and the goal page.
- What the owner can do: everything a to-do row offers (tick, menu, date, move, delete, undo).

## Where they overlap

1. **Same row.** `GoalStepRow` draws both. A to-do becomes a `TodoRefRow`. A target becomes a plain `TodoRow` with a checkbox. Same height, same checkbox, same text style. The only visible change is a missing menu on the target.
2. **Same section look.** `goal-body.tsx` shows "To-dos" and "Targets" as two `GoalSection` blocks, one after the other, each with a count. Nothing says why a line is in one and not the other.
3. **"Add to-do" makes a target.** On the "Add to-dos" screen (`screens/goal-todos/`), a line the owner types new goes to `queueNew()` in `flows/goal-link-flow.ts`. That calls `queueTargets()`. So the new line lands under Targets, not To-dos. The toast says "Added to {goal}".
4. **The Goal builder does the same.** In `screens/build/goal-build.tsx` the step asks "Which to-dos lead to {goal}?". New typed lines become `targets`. The owner thinks they wrote to-dos.
5. **Two add controls, two shapes.** To-dos: a full button "Add to-do" that opens a screen. Targets: an inline field "Add target", placeholder "Enter a target". The same goal has both, and the bigger one leads to targets anyway (point 3).
6. **Same count.** Percent is done over total across targets plus steps (`goals.md`, constraints). The bar says "3 of 7 done". The owner cannot tell which lines it counted.
7. **Same win.** A done target and a done toward to-do both become a Win (`winsOf()`, `kind: "target" | "todo"`). The screen does not show the kind.
8. **Same tick, different result.** `doneStep()` in `flows/goal-flow.ts` ticks a to-do through the to-do flow. For a target it calls cross-off with the toast "Done: {text}. It counts toward {goal}." The owner sees one checkbox and gets two behaviours (repeat and dates exist for one only).
9. **Words.** The Add menu hint is "A big aim, with targets to cross off" (`content/add.ts`). The builder never asks for targets. "Cross off" never shows on screen; the checkbox reads as "done", the to-do word.
10. **A goal can hold its own `# To-dos`.** Those lines are steps too. So a goal note can hold two checklists, `# Targets` and `# To-dos`, in the same file, with the same line format.

## Why it feels foggy

- **No different shape.** The intent makes a target a milestone: a measured state you reach ("Bench 205 lb"). A to-do is an action you take ("Book a trainer"). The app gives both the same checkbox row. Shape is what tells a person what a thing is. Same shape, same thing.
- **The app breaks its own split.** "Add to-do" and the builder's "to-dos" step write targets. So the owner's lines end up in the wrong list, and the lists stop meaning anything.
- **No rule the owner can say.** "Is this a target or a to-do?" has no one-line answer on screen. Both are ticked, both count, both become wins.
- **Targets are second-class to-dos.** They look like to-dos but cannot be edited, dated or moved. That reads as a bug, not as a different kind of thing.
- **No ladder.** A ladder is the reason targets exist. The screen shows a flat list, with no order, no "next rung" and no numbers. Without the ladder, a target is just a to-do that lives in an odd place.

## Ways forward

### A. Targets become milestones with their own shape (pick)

- For the user: targets show at the top, under the progress bar, as a ladder of rungs (done rungs dated, the next rung marked). No checkbox row. A tap on the next rung says "Hit it?". To-dos stay below as normal to-do rows. "Add to-do" makes a real to-do with `· toward`. The builder asks two clear questions: "What does done look like?" (targets) and "What will you do?" (to-dos).
- One rule on screen: "A target is where you want to get. A to-do is what you do to get there."
- Progress: the bar counts targets only, when the goal has targets. To-dos feed the "+N this month" line and Wins. A goal with no targets counts its to-dos, as today.
- Data: no change to the file format. `# Targets` stays. `queueNew()` and the builder write to-dos under the goal's `# To-dos` (or Inbox) with `· toward`, not targets.
- Cost: medium. A new ladder part, a fix in two flows, a change to the percent code in `reports/goals.ts`, words in `content/goals.ts`. Needs a `design-mock` round first.

### B. Merge them: a target is a to-do with a flag

- For the user: one list of to-dos on the goal. Any to-do can be marked "target" (a star or a "milestone" tag). Marked ones show bold and count as wins.
- Data: drop `# Targets`. Move each target line to `# To-dos` with a new token like `· target`. Needs `brain migrate` for old goals and a change to the line parser in `engine/shared/line/`.
- Cost: high. A new line token, a migration, parser and test changes. It also loses the ladder idea from the intent; aims 2 and 3 in `goals.md` need a rewrite.

### C. A target is a measured number only

- For the user: a target holds a number and a unit, like "Bench: 185 → 225 lb". The owner logs a new value. The bar fills by value, not by ticks. Anything that is not a number is a to-do.
- Data: a new target line shape (`- Bench: 185 / 225 lb`), a log of values, a new route. The checkbox targets of old goals need a move to to-dos.
- Cost: high. New data format and new screens. It fits "Get jacked" well, but not goals with no number, like "Learn Spanish".

## Pick

A first. It keeps the file format, fixes the two flows that write targets by mistake, and gives each kind its own shape and its own rule. C can come later as an extra field on a rung, inside step U6 (goals rethought). B costs the most and removes the ladder the intent asks for.
