# Intent: Me and intake

**Intent:** the brain learns who the owner is, in their own words, and uses it to make every other part fit them. Each intake either enriches what the brain already knows or collects new information.

## Problem

- The brain cannot help well if it does not know the owner's values, limits and aims.
- The owner will not write about themselves from scratch, but they will answer good questions.
- Some of what the owner knows about themselves sits in outside material, like workbooks or old journals.

## Aims

1. The owner can start an intake any time. The full intake runs in a chat with their own agent, with the intake skill. In the app, Intake is in the Other list on +. It shows the questions that wait, one at a time, with Next and Skip.
2. The intake asks one question at a time and ends at once on the stop word.
3. An intake that is cut off picks up where it stopped.
4. Each answer lands where it belongs: a fact about the owner in a lens, a fact about a subject in that subject, a to-do in To-dos, a goal idea in Goals for their yes.
5. Each lens shows what the owner said, newest first, with the date and a link to the raw talk.
6. The owner can add new material, like a workbook, and the brain learns from it.
7. Goals and decisions use what the brain knows about them.
8. The first intake asks the owner to start with their work or with themselves. Each track runs until it is scoped, then moves to the other. Both use the same exercises, framed two ways. Specs: [intake-tracks.md](../design/intake-tracks.md), [intake-work-track.md](../design/intake-work-track.md).
9. The owner sees how they changed. An old answer comes back next to a new one, spaced so that settled answers rarely return and most of each session is new ground. The old answer is never edited.
10. The owner can start a short exercise any time, apart from the stages, in three groups: how I think, who I am and where I'm going. Examples: a resistance compass, reminders for a hard day, an ideal day next to the real one, a letter to their future self. Each saves to the same lenses as the stages. The intake splits into four layers: track, stage, area check-in and short exercise. Spec: [intake-exercises.md](../design/intake-exercises.md).
11. The values stage finds values in more ways than moments: what brings joy and how often, deal breakers, role models, and the compliments and criticism that stayed. The owner picks 5 to 10 values and ranks a top 3. The future stage adds the vision: a dream and why it matters, what they would let go of, the people in it, and 3 and 10 years out. The top values, calling and dream are what goals and decisions get held up against (aim 7).

## User

The owner, when they have the energy to reflect. Never at a set time.

## Constraints

- Lenses: now, day, people, values, wellbeing, story, identity, future, mindset, profile. One note each in `me/`. Mindset holds the thoughts that come up most, what sets them off, beliefs being rewritten, what the owner resists and the chances they find in a challenge.
- Lens writes apply the privacy level in the `privacy` field of the lens note.
- Raw talks live in `sources/intake/` and are never edited.
- Never diagnose, label or explain the owner to themselves. Record only links they make.
- Sense of self is a life area (`areas/sense-of-self.md`). It holds to-dos and links for building their sense of self. The values, story and identity lenses hold who they are.
- A lens is about who the owner is and how they feel. An area is about what they handle. Each lens says where its line with the areas sits, so one fact lives in one place.
- A lens note is a subject. The helper may file to-dos, facts and notes into it, and it shows in the subject picker. Two lenses are shut: one set to `skip`, and At a glance (`profile`). The owner checks every item on the check screen first. The helper still never reads a `me/` note as a source for split, questions or enrich.
- A lens note is made the first time the intake saves to it or sets its privacy. Until then it does not exist. Wellbeing, identity and mindset start at `headline` until the owner changes it in stage 0.
- Open threads are saved questions for a later chat. They live as checklist lines under `# Open threads` in their lens note, not as files: `- [ ] What made weeks feel lighter in the past? · ★ · depth 2 · 2026-11-04`, or `- [x] … · talked · 2026-11-04` once talked.
- An intake session is a file in `.reports/` (git ignores it). Every `brain intake …` call, including a non-TTY agent run, shares it: who was asked, who was offered a note, and what got written.
- A subject gets its note when the owner answers, because it then has its own facts. A skipped question writes nothing.
- Every edit to an existing note goes through one logged change, so the `undo` tool of `brain serve` reverses it. A new note is not undone by the `undo` tool of `brain serve`: the summary says to move it to `.archive/`.
- Taking something back (`brain intake redact "words"`) is the one place intake removes text. It removes every intake line, quote and thread that holds the words, and blanks the matching raw answers in `sources/intake/`.
- In the app, an answer saves when the owner taps Next. There is no step to check or fix its short line.
- In a chat, the agent saves each answer at once. It never asks the owner to confirm a line or to allow a save, also for a hard memory. The owner fixes a wrong save with undo or redact (owner, 2026-12-20).
- One answer is one save and one change: the lens line, the raw answer, each fact about a subject in that subject's note, and the open thread it answers, closed. The save picks the session number. Its reply shows the line as saved and what each named subject's note says, so the agent adds what is new and asks the owner when the two disagree.
- With the home helper on, each saved answer works like a journal entry ([helpers.md](helpers.md) aim 2). It shows as one row in Inbox, with a loading state while the helper reads it. When the helper is done, a tap on the row opens the same check screen as a journal entry: what was found in it (to-dos, facts, notes, open questions and goal ideas, each with its subject). The owner keeps or removes each item, then confirms. Only kept items are filed, each marked `· by <model>`. Nothing from an answer files itself. Answers saved before the helper was on can be sent to the helper in one tap, from a row in Inbox. With the helper off, answers wait for a Claude chat, as now, and do not show in Inbox. Screens: [found-check-spec.md](../design/found-check-spec.md).
- The helper looks for open questions and for to-dos toward a goal as hard as for plain to-dos. An open question is what an answer leaves open: not sure, not decided, or to find out. A kept one goes under the subject it is about, marked open: `- 2026-12-10 · open · Should the shed hold a workbench?`. A to-do points at a goal with `· toward` only when the goal is not done. The helper gets the list of goals that are not done.
- Open questions show during the intake too. The intake can ask one back, so the owner can answer or close it there.
- The owner picks who runs the intake: a model on the home server (the home helper), or Claude in their own AI app through MCP. They pick at the first intake and can change it in Settings. Both get the same stages, rules and saves, because the server enforces them ([intake-mcp-spec.md](../design/intake-mcp-spec.md)). Claude on the home server itself reaches `/mcp` on `127.0.0.1`, so it needs nothing online.
- No daily prompts or nags.
- Reminders for a hard day are the owner's own words, built from their values and the compliments that stayed with them. They open only when the owner asks. The helper never writes a reminder, a reframe or a chance for them. If the owner is stuck, it gives the shape, never the words.
- Feelings about the owner themselves go in a lens.
- A feeling that names a subject goes in that subject only, in the owner's phrases, grouped by what it is about (see [brain.md](brain.md)).
- If the owner mentions self-harm, stop and share 9-8-8. In the app, the device checks the words as soon as an intake answer or a journal entry is saved, even with no signal, and shows the 9-8-8 screen at once. If the home server finds it later, the screen shows then. The save still happens. The owner can turn the 9-8-8 screen off in Settings. It is on by default, and each device keeps its own choice. With it off, the app shows no 9-8-8 screen and no 9-8-8 line.

## Not built yet

This file is the intent. The app does not do these parts yet. The step IDs are in [roadmap.md](../roadmap.md).

- The work track and the handoff between tracks (aim 8). Steps N3 to N6b. The track value and `brain intake track work|self` are built.
- Look back and the growth view (aim 9). Steps N7, N7b and N8.
- Open questions on a subject page, and the intake that asks one back. Steps N10 and N11. The check screen shows open questions today.
- Picking who runs the intake. Step W12. The local model intake in the app is R4.

## Open questions

None now. Mindset gets its own lens (owner, 2026-12-09).
