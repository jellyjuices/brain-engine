# Spec: check what the helper found

A journal entry or a saved intake answer shows as one row in Inbox. With the home helper on, the helper reads it for new to-dos and notes. A tap on the row opens the check screen. Only what the owner keeps is added. Intent: [helpers.md](../intent/helpers.md) aim 2, [me-and-intake.md](../intent/me-and-intake.md). Engine: [jobs-spec.md](jobs-spec.md).

## Rules

- Nothing is added until the owner taps the add button on the check screen.
- Every item starts kept, so a source the helper read right takes one tap.
- A row shows one state mark at most. The words never say the helper works while it waits.
- A ready row stays ready if the helper is turned off later. Checking needs no helper.
- A resource ticked for break-up shows as an Inbox row and opens the same check screen.

## Inbox rows

Rows keep today's order, newest first. A row never jumps when its state changes.

| Where | What the owner sees | Taps | Sent |
| --- | --- | --- | --- |
| Journal entry, reading | Journal icon, the entry's title, "Finding to-dos and notes", a spinner. The same while it waits its turn | None | `GET /api/groups` every 5 s while a row reads |
| Intake answer, reading | Intake icon, the question, "Finding to-dos and notes", a spinner | None | As above |
| Resource, reading | Resource icon, its title, "Finding to-dos and notes", a spinner | None | As above |
| Ready | The icon and title, what was found as the second line ("2 to-dos, 3 notes"), the green dot | Opens the check screen | Nothing |
| Could not read | The icon and title, "Could not read. Tap to try again." No spinner, no dot | The row reads again. If the helper is not running, an error toast says "The helper is not running on your home server." | `POST /api/jobs/retry` |
| Nothing found | No row. The entry stays in Journal, the answer in its lens | None | Nothing |
| Helper off, journal entry | The icon and title, "Waits for a helper". No spinner, no dot | Opens the entry | Nothing |
| Helper off, resource | The icon and title, "Waits for a helper". No spinner, no dot | Opens the resource | Nothing |
| Helper off, intake answer | No row | None | Nothing |
| Older answers, once the helper is on | One row at the top: "Find to-dos and notes in 4 older answers" | Each answer becomes a reading row | `POST /api/groups/queue` |
| "N to sort" banner | Counts captures, adds still sending, and ready rows. Reading and waiting rows are not counted | Opens Inbox | Nothing |

## Check screen

A full screen, like a builder step, with no step count.

| Where | What the owner sees | Taps | Sent |
| --- | --- | --- | --- |
| Top bar | Back arrow, "Sort" | Back to Inbox. Nothing is added. The row stays ready, with the owner's keeps and subject changes saved on this device | Nothing |
| Title | Says the kinds found: "Add new to-dos and notes?", "Add a new to-do?", "Add new notes and a goal idea?" | None | Nothing |
| Under the title | The source: "Found in your journal entry “<title>”, <day>. Each goes to the subject shown." For an answer: "Found in your answer to “<question>”, <day>. …" | None | Nothing |
| Groups | "To-dos", "Notes", "Goal ideas", each with its count of kept items. Facts and notes share Notes, because both land in a subject's Notes | None | Nothing |
| To-do | A tick box, then the to-do as it shows on To-dos: its words, the subject with its area dot, the When chip, the goal the helper gave it, and the check mark when the helper was unsure | Tick box: keep or remove. The words: the subject picker | Nothing |
| Note | A tick box, then the line as it shows on the subject: the day, "note", the subject. The owner's feeling words show in quotes | As a to-do | Nothing |
| Goal idea | A tick box, the goal icon, the idea, "Goals" as where it goes | Tick box only | Nothing |
| A removed item | Faded, in place, tick box empty | Tick again to keep it | Nothing |
| Subject picker | "Pick a subject", the same picker as the sort sheet's "Somewhere else", with "Add new" at the end | A pick moves the item to that subject, keeps it, and clears the check mark | Nothing |
| Goal row | At the top of the subject picker, only for a to-do that the helper gave a goal. The goal, or "No goal" | Opens "Pick a goal": "No goal", then the active goals | Nothing |
| Button | "Add 5 to your brain". When every kept item goes to one subject: "Add 2 to Maya". With none kept: "Done". Busy while it sends, and never sends twice | Adds the kept items | `POST /api/groups/keep` with the kept ids, each changed subject and each changed goal (`toward`, empty for no goal) |
| Care | An answer the helper marked for care shows the 9-8-8 line above the groups, as the intake does. Not shown when 9-8-8 help is off in Settings | None | Nothing |

Why the owner can change a subject here: a wrong guess is fixed where it is seen, so a right item is never removed or added to the wrong place.

## After the button

| Where | What the owner sees | Taps | Sent |
| --- | --- | --- | --- |
| Inbox | The row is gone | None | Nothing |
| Toast | "Added to Money, Maya and Home", three names at most ("Added to Money, Maya and 2 more"), with Undo. A kept goal idea names Goals | Undo takes back every added line in one step, and the row comes back ready | `POST /api/undo` |
| None kept | The row is gone. Toast "Nothing added", no Undo. The entry or answer is unchanged | None | `POST /api/groups/keep` with no ids |
