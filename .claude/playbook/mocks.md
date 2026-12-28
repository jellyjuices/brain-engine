# Mocks

How an agent shows the owner new UI before it builds it. A mock is the owner's review tool. It lets him approve each screen and feature while work keeps moving. A repo skill or rule (such as brain-engine's `design-mock`) adds only the repo's facts: where mocks live, the gate commands, the spec folder. It links here for the rest and never copies or changes these rules.

## When a mock is needed

- Every new screen.
- Every new feature that a user sees or touches.
- Every redesign of a screen or flow.

The build step for that screen waits for the owner's approval. Other steps keep going. A fix to an approved design needs no new mock.

## Labels

- Every mock has a label: one letter and one number, such as `A1` or `B3`.
- The letter is one topic: one screen, one flow or one feature.
- The number is one option for that topic. `A1`, `A2` and `A3` are three ways to do topic A.
- A revision keeps its label. Say in one line what changed.
- A new option gets the next free number. A new topic gets the next free letter.
- Never reuse a label in the same review, also after the owner drops it.
- Use the label in the file or story name, in the mock's title on screen and in every message about it.

## One mock, all states

A mock is interactive. the owner clicks it to see the states. Never make a separate mock for a state.

- Hover, focus, pressed, selected, open, closed, disabled and loading work live in the mock.
- Data states the owner cannot reach by clicks (empty, error, long text, many rows) go in one small scenario switch inside the same mock. They do not get a label.
- Never list states in the hand-off ("A1 hover, A1 focus"). the owner finds them by use.

## How many

- One option per topic by default.
- Add a second or third option only for a real design choice, such as a different layout or flow. A colour or spacing change is not an option.
- At most 3 options per topic.

## How to build it

- Use the real parts of the repo. Never redraw a part that already exists. If the mock needs a new prop or variant, add it to the real part with a test.
- Put the mock in the real screen frame: the same shell, layout and spacing.
- Use real-looking content: real names, dates and amounts. Never "foo" or "lorem ipsum".
- Fake data and no-op handlers are fine. Navigation inside the mock must work.
- Where it lives: the repo rules name the place. Default with Storybook: one story file per topic in the repo's mocks folder. Default without Storybook: one HTML file per topic in `mocks/` that opens in a browser with no server.
- Run the repo's quick gate once. Fix what fails.
- Never start Storybook or a dev server. the owner opens the mock.

## Hand-off

Send one message, then stop and wait for feedback:

1. How to open the mocks: the exact command or file path.
2. One line per label: what it is and the one thing to try. Example: "A1, inbox with the new filter bar. Try a filter, then clear it."
3. At most 2 questions, each with 2 options and your pick.

On a roadmap, a mock review is one "For the owner" row, such as "Check mocks: inbox filters (A1 to A2)".

## Feedback

- Feedback is per label. Change only the label the owner names.
- Reply with one line per changed label.
- When feedback teaches a general rule, add one line to the repo's UI rules.
- When the owner sends a screenshot, fix the cause in the real part, not only in the mock.

## When the owner approves

Do steps 1 to 4 in the same turn as the approval.

1. Move the mock to the group "Approved", which comes right after "Mocks". In Storybook, change only the story `title`. The file stays where it is.
2. Name the mock in each roadmap step that builds it: the label, the story path and the file. The mock is the spec for all that the eye sees. Never describe the layout, the spacing, the colours or the parts in words.
3. Write down only what the mock cannot show:
   - the data that each part reads and writes, and the route it comes from
   - what occurs on a failure and offline
   - what stays as it is today
   - the real parts and files that change, and where the words go
   - "Done when" lines that a test or a check can prove

   Check each line in the code. Detail longer than two lines goes in a spec in the repo's spec folder (default `docs/design/`). Use a spec that fits before you make a new one.

4. Look for each thing in the mock that no route or file can give today. Make it its own step, before the screen step.
5. Build from the mock and the spec.
6. Delete the mock when the build lands. Keep a file that another mock imports. Git keeps the rest.
