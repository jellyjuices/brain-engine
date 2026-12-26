# Intake tracks: pick a track, then hand off

The first intake asks the owner which track to start with. Each track runs until its own "scoped" point, then hands off to the other. Both tracks use the same exercises, framed two ways. The source is the owner's workbook notes (Dream Life Blueprint).

- **Self track:** who the owner is, how they feel, what they want from life. Today's stages 0 to 11, made deeper. This file.
- **Work track:** clients, projects, career and how the owner works. Spec: [intake-work-track.md](intake-work-track.md).

## Stage 0: the track picker

Stage 0 stays shared. After the three-line explanation, privacy and the stop word, ask:

> "Where should we start: your work, or you and your life? We get to the other one after."

| Answer                 | Saves                                   | Next stage                       |
| ---------------------- | --------------------------------------- | -------------------------------- |
| Work                   | `track: work` in `.brain/settings.json` | Work track, first stage          |
| Self, or no clear pick | `track: self`                           | Self track, stage 1 (brain dump) |

- One question, two choices. No third "both" choice. Reason: a tired owner needs one clear path.
- The owner can switch at any time: "Let's do the work part now." The helper runs `brain intake track work|self`. Stages already done stay done.
- `brain intake status` shows the current track, its stages and the other track's state in one line.

## The intake screen

**The mock is the spec for the look and the texts:** J1, "Approved/Intake track" in Storybook, `app/src/mocks/intake-track.stories.tsx` (owner said yes, 2026-12-26). This section holds only what the mock cannot show. The steps are N6b1 to N6b5 in [roadmap/intake-tracks.md](../roadmap/intake-tracks.md).

A **phase** is a stage that the app shows. The self track has 7 phases (stages 1 to 7). The work track has 10 (stages W1 to W10). The name of a phase is the `name` in `STAGES` (`engine/src/intake/stages.ts`).

### Questions by phase (step N6b1)

Today `GET /api/intake/next` gives at most 10 saved questions, from all the notes in Me, with no stage. No route gives the first question of a stage. That question is only in the text of `stages.md` and `stages-work.md`, in the `.claude/skills/intake/` folder of the brain.

`GET /api/intake/next` keeps `threads` as it is, for the agents and the older apps. It also gives both tracks, so the app needs one read for the whole session:

```ts
interface IntakeNext {
  threads: IntakeQuestion[];
  track?: "self" | "work";
  tracks?: Record<"self" | "work", IntakePhase[]>;
}
interface IntakePhase {
  key: string;
  name: string;
  questions: IntakeQuestion[];
}
interface IntakeQuestion {
  question: string;
  lens?: string;
  privacy?: "full" | "headline";
  stage?: string;
}
```

- **The first question.** It is the first text in quotes in the "Starts with" column of the stage. The server reads the copy in the brain, as `stageText()` does today. The engine code holds no copy of the questions.
- **When the first question waits.** It waits until one of these is true: the stage is done, a saved question with the same words exists at any status, or a raw talk in `sources/intake/` has the same question.
- **Saved questions.** After the first question comes each open question of the `lens` of that phase, in the order of today. If two phases of a track have the same `lens`, the first phase gets the saved questions.
- **`stage`.** Only a first question has it. A stage with no `lens` (`dump`, `work-dump`, `work-map`) gives a question with no `lens` and no `privacy`.
- **Privacy.** A `lens` at `skip` gives no question.
- **After both tracks.** If no question waits in either track, `self` also holds stages 8 to 11.
- **No stage files.** If the brain does not have the two files, the reply has no `track` and no `tracks`.

Done when, each with a test in `engine/test/`:

- A new brain from `starter/` gives 10 work phases and 7 self phases, each with one question.
- A done stage gives no first question, and its saved questions still show.
- A question with `lens` `day` shows in "A real day" and in "Work day".
- A `lens` at `skip` gives no question.
- With no stage files, the reply is the same as today.
- The MCP tool `intake_next` still gives `threads`.

### Save, skip and change the track (step N6b2)

Today the save route needs a `lens`, cannot mark a line `· work`, and does not keep the fact that a first question was asked. The skip route refuses a question that is not saved. Only `brain intake track` changes the track.

| Route                                   | New input                                    | What it writes                                                                                                                                                                           |
| --------------------------------------- | -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /api/intake/save`                 | `stage`, for a first question                | The line, as today. For a `work-` stage it adds `· work` (`frame: "work"` in `saveLens()`). The question is kept as a saved question with the status `talked`. All of this is one change |
| `POST /api/intake/save`, with no `lens` | `stage` is `dump`, `work-dump` or `work-map` | Each line of the answer becomes one Inbox item with the tag `intake` (`brainDump()`). The stage is marked done (`markStage()`)                                                           |
| `POST /api/intake/skip`                 | `stage`, for a first question                | The question is kept as a saved question with the status `parked`. For a stage with no `lens`, the stage is marked done                                                                  |
| `POST /api/intake/track`                | `track`: `work` or `self`                    | The track (`setTrack()`). It is a new route, because no route writes the intake settings. The MCP tool is `intake_track`                                                                 |

- The app never marks a stage with a `lens` as done. Reason: the app asks one first question, and the intake in a chat goes deeper on the same stage.
- Undo of a save or a skip also puts the first question back. A save to Inbox has no Undo, the same as an add to Inbox today.

Done when, each with a test in `engine/test/`:

- After a save or a skip with `stage`, `GET /api/intake/next` does not give that question again.
- An answer to "Work day" ends with `· work`. An answer to "A real day" does not.
- Three lines for "Brain dump" make three Inbox items, and nothing changes in `me/`.
- After Undo, the question waits again.
- An unknown `stage` or `track` gives status 400.
- `mcp-parity.test.ts` and its snapshot have `intake_track`.

### One question on the dark page (step N6b3)

This step uses the saved questions of today (`threads`). It does not need N6b1 or N6b2. It shows no progress bar.

| Mock file                                               | Real file                                                                                                                            |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `intake-track-dark.ts`                                  | New `app/src/hooks/use-dark-page.ts`. The dark tokens for `data-theme="dark"` are built                                              |
| `intake-track-room.tsx`, `intake-track-room.module.css` | New `screens/intake/intake-room.tsx`, and `intake.module.css`                                                                        |
| `intake-track-question.tsx`                             | New `screens/intake/intake-question.tsx`. It replaces `intake-answer.tsx`: delete that file                                          |
| `intake-track-moment.tsx`                               | New `screens/intake/intake-moment.tsx`                                                                                               |
| `use-mock-box.ts`                                       | `useLiveText()`, connected as in `screens/note/note-editor.tsx`                                                                      |
| `intake-track-asked.tsx`                                | `screens/intake/intake-asked.tsx`                                                                                                    |
| `intake-track-screen.tsx`, `use-intake-track.ts`        | `screens/intake/intake-queue.tsx`, `hooks/use-intake-questions.ts`                                                                   |
| `intake-track-words.ts`                                 | `app/src/content/intake.ts`, with the words of [words-spec.md](words-spec.md). Leave out `title`, `scenario`, `scenarios` and `said` |

- **Dark page.** The hook sets `data-theme="dark"` on the page root while the intake is open, and removes it on leave. It also changes both `theme-color` tags of `app/index.html` to the dark value, then puts them back.
- **Page frame.** Add `intake` to `FLUSH` in `app/src/shell/screen-host.tsx`.
- **Next.** The save stays as it is today: the device makes the short line (`shortenAnswer()`), the button is busy during that time, and the message after the save names the place and has Undo. The mock does not show this message.
- **Skip with an empty box.** It works as today: the question is parked, and the message has Undo.
- **Skip with words in the box.** It writes nothing to the home server. The question comes back the next time the intake opens, with its words. Reason: the message in the mock says that the words stay with the question.
- **Words that are not saved.** They stay on this device with `useDraft()`, one draft for each question. A save removes the draft. The back gesture keeps the draft too.
- **The count on the last page.** It counts the answers that the home server or the offline queue took in this session. A refused save does not count. Undo takes one away.
- **Close intake.** It goes back, or to `/add` if there is no page to go back to.
- **Tags and names.** A tag stays in the text as `#tag`. The save route has no field for tags. The server makes the links for names (`linkKnownNames()`).
- **Offline.** The questions come from the home server, so the intake cannot open offline. The offline, error and loading states stay as they are today, on the dark page. If the signal goes after the intake is open, the answers wait in the offline queue.
- **9-8-8.** The care check stays as it is today. The care page is not always dark.
- **An open question from a subject page** (`/intake?about=…&line=…`). It still works offline and still closes the question. After a save, the page of the mock shows in place of the direct return to the subject. If the question is not on the subject any more, the state stays as it is today.

Done when, each with a test in `app/test/`:

- The page root has `data-theme="dark"` while the intake is open, and not after.
- Skip with words sends no request, and the words are in the box when the intake opens again.
- Done shows the number of saved answers. A refused save is not in the number.
- After a save from a subject page, the button of the last page opens that subject.
- The tests of today for a double tap, a slow server, offline, an error and 9-8-8 pass on the new parts.

### Speak an answer (step N6b4)

- The mic is `VoiceButton` with `useVoice()` (`app/src/components/add-panel/`), and the wave is `SoundWave`. Do not build a second recorder.
- The mic shows only if voice is ready, as in the journal.
- The text goes in the box at the caret. The recording is not kept.
- Done during a recording stops the recording and puts its text in the box. Then the last page shows.
- With no signal, the recording works as it does today: its text goes to the journal later, and the message says so. No words are lost.

Done when, with the fakes in `app/test/voice-fakes.ts`: the text of a recording is in the box, Skip and Next are off during a recording, Done keeps the text, and no mic shows if voice is not ready.

### Phases and the two tracks (step N6b5)

- **The current phase** is the first phase of the track that has a question. The phases before it count as done in the progress bar.
- **One read.** The app reads `GET /api/intake/next` when the intake opens. It goes from phase to phase with no new read. A question that is in both tracks shows once.
- **Send `stage`.** A save or a skip of a first question sends its `stage`. For a question with no `lens`, the app sends the full text and does not make a short line. The message says that the items are in Inbox.
- **A covered track.** A track is covered when none of its phases has a question. The app does not run the check of "Handoff" below. Reason: two lines of that check need a chat.
- **Start the other track.** The button sends `POST /api/intake/track` through the offline queue. Done on that page sends it too.
- **Both tracks covered.** The next time the intake opens, it goes on with stages 8 to 11 if they have a question.
- **No `tracks` in the reply.** The screen shows the saved questions with no progress bar, as in step N6b3. The "No questions" page shows if none waits.
- **The Intake row on the Add page** (`screens/add/add.tsx`). It reads the same route. Offline, on an error and while it loads, it shows the text of today (`copy.add.intakeHint`).
- **A brain with no `track`** starts on the self track. The intake screen does not ask for the track. The first setup asks for it (mock S1, not approved yet).

Done when, each with a test in `app/test/`:

- The bar and the heading show the first phase with a question.
- The last answer of a phase shows the next phase with no new read.
- The last answer of the work track shows the covered page, and the button shows the first question of the self track and sends the track.
- A reply with no `tracks` shows the saved questions and no bar.
- The Add row names the phase, and shows the text of today when offline.

**Mock files.** The Onboarding mock (S1) also uses the room, question, moment, dark, data and hook files of J1. The editor mocks use `use-mock-box.ts`, and other mocks use `MockFrame` in `intake-track-frame.tsx`. When N6b5 lands, delete the story and each J1 file that no other mock imports.

## Handoff

These rules are for an intake in a chat. For the app, see "Phases and the two tracks" above.

A track hands off when its "scoped" check passes. The helper says so in one line and starts the other track's first open stage. It does not ask permission (the SKILL rule: keep going, stop only on their words).

| From | Scoped when                                                                     | Hands over                                                                                                    |
| ---- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Self | Stages 1 to 7 are done or skipped. Story, identity, mindset and future may wait | People who show up at work, work worries from the brain dump, career lines from Now and Context               |
| Work | The check in [intake-work-track.md](intake-work-track.md) passes                | Work people who matter outside work, fears and beliefs not only about work, energy patterns from the work day |

**Shared stages run once.** When a stage in one track covers the same ground as a stage in the other (people, values, story, future, mindset), the second track reads the lens first. It asks only the work or the life side that is missing, then marks its stage done. Reason: asking twice wastes the owner's energy and makes two copies of one fact.

## Interview stance (both tracks)

Add to the intake skill as a short list. These shape how the helper asks, not what it asks.

1. **Curious, not checking.** Ask to find out, never to confirm a guess.
2. **Rough is fine.** Say so once at the start: "Half sentences are fine. Honest beats tidy."
3. **Feelings count.** When an answer has a feeling in it, reflect the feeling as well as the fact.
4. **Chase the thread with energy.** This already exists (follow one branch). Keep it.
5. **Look back when something shifts.** See "Looking back" below.

## Looking back

Growth shows when the owner sees an old answer next to a new one. Old lines never change. Each new line sits next to the old one, so the brain grows richer over time.

The owner does an intake once or twice a month, once a week at most. So a look back must be rare, and it must have a reason. **A look back is set off by a shift, not by a clock.** A clock is only the backstop for lines that nothing has touched in a long time.

### What the research says, and what it means here

| Finding                                                                                                                                             | Source                                                                                   | Rule it gives                                                                      |
| --------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| People misjudge their past selves. They rate a distant past self worse than it was, to feel they grew. They also expect to change less than they do | Wilson and Ross 2001; Quoidbach, Gilbert and Wilson 2013 (both challenged in later work) | Compare against the saved line, never against memory. Old lines never change       |
| Values hold their rank order over years in adults (about .7 to .8 over 4 years). They shift slowly                                                  | Vecchione et al. 2016                                                                    | Never check values on a short clock. A values look back needs a reason             |
| Life stories show both continuity and change over 3 months to 3 years. In midlife, little changes over 5-year gaps                                  | McAdams et al. 2006; Northwestern midlife study                                          | Story lines come back on a turning point, or after years                           |
| What changes a person is less the event and more how they read it ("a lesson learned")                                                              | Jackson et al. 2010, turning points in midlife                                           | Look back after a big change, and ask what they take from it                       |
| Reflection out of curiosity helps. Going over threats and losses again and again (brooding) harms, and the two slide into each other                | Trapnell and Campbell 1999; Takano and Tanno 2009; Nolen-Hoeksema                        | Never bring back a hard line on its own. Cap how often a look back happens         |
| Looking at a hard memory as an observer ("the you back then") lowers brooding, and is not avoidance                                                 | Kross and Ayduk 2005, 2010                                                               | Ask a look back from a distance                                                    |
| Experience alone does not teach. Reflection closes the cycle: what happened, what you make of it, what you try next. Each pass adds a layer         | Kolb 1984; Gibbs 1988                                                                    | A look back ends with "what do you take from it", and may give a to-do or a thread |
| Burden comes from how often people feel asked, more than from length                                                                                | BLS Consumer Expenditure burden study; Porter et al. 2004                                | Count look backs per session, and leave sessions with none                         |
| Life review works as a set block of about 6 to 8 sittings, not sprinkled through daily life                                                         | Haight 1988; recent life review meta-analysis                                            | A yearly look back is its own session, chosen by the owner                         |

[UNCERTAIN: I read only abstracts and summaries for most of these. The research holds for the direction of each rule. It does not give exact months.]

### Three things that set off a look back

**1. A shift in a new answer (the main one).** After each saved answer, the helper checks the owner's older lines in the same lens and about the same subjects. It looks for an old line the new answer:

- **contradicts** ("I hate managing people" then, "I liked leading the team this month" now),
- **shifts** (a value, fear, want, belief or reframe that has moved), or
- **echoes** after a long gap (the same thought, a year or more later).

An old line counts only if it is at least 6 months old. A newer line is just context, not growth. A line marked `settled` counts only for a contradiction.

What happens next:

| Case                                                             | Action                                                                                                                                       |
| ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| No look back yet this session, and the owner has energy          | Ask it now, in one question (see "How it asks"). Then go back to the branch they were on                                                     |
| A look back already happened this session, or the owner is tired | Save it as a look-back thread: `brain thread add "…" --lens <lens> --revisits <line id>`. It waits for a later session or a yearly look back |
| The old line is a low point, a hard memory or a trauma headline  | Never ask. Save a thread only if the owner says yes to "Want to look at that again some time?"                                               |

**2. A turning point.** The owner names a big change: a move, a new job or client, a breakup, a loss, a health change, a birth. The helper offers once: "That is a big change. Want to look at what you said before about <the lenses it touches>?" On no, nothing is saved. On yes, it walks at most 3 old lines from those lenses.

**3. The yearly look back.** This is a session the owner starts. `brain intake status` shows "A yearly look back is ready" once a lens has lines a year old or more. It never asks. The session walks the look-back threads first, then lines that nothing has touched, lens by lens. It stops on the stop word as usual.

### What can come up in the yearly look back

The clock only says what is old enough for the yearly session. It never puts a line into a normal session.

| Lens                               | Old enough after                           | If it still holds                                                                            |
| ---------------------------------- | ------------------------------------------ | -------------------------------------------------------------------------------------------- |
| now, day                           | 6 months                                   | Next time after 1 year, then 2                                                               |
| people, wellbeing, mindset, future | 1 year                                     | Next time after 2 years, then 4                                                              |
| values, story, identity            | 2 years                                    | Marked `settled`. Comes back only on a contradiction, a turning point or when the owner asks |
| profile                            | Never. It is rebuilt from the other lenses |                                                                                              |

- A line that held twice is marked `settled`, whatever its lens.
- A line that changed starts again from its first wait. The new line gets its own wait.
- A skip counts as a look. It waits as if it held.

### How much

- **One look back per session at most,** from any cause, unless the owner asks for more.
- **None in two sessions in a row,** unless the owner starts it or names a turning point. At one intake a week, that is about two a month at most.
- **A look back never opens a new branch.** If the owner has more to say, save one line and a thread. Reason: the session stays on new ground.
- **Never two look backs at the same line in one year,** unless the owner asks.

### How it asks and saves

1. Show the old line with its date, in the owner's words: "On 4 March you said: 'I only feel useful when I'm busy.'"
2. Ask from a distance, with an open question: "Looking at the you who said that, what do you notice now?" Not "Is that still true?" Reason: distance lowers brooding, and a yes or no question gets a yes or no.
3. Close the cycle with one question: "What do you take from that?" It is optional. If an action comes up, it becomes a to-do.
4. Save the new line next to the old: `brain intake save <lens> "line" --revisits <line id> --held|--changed`. Never edit or delete the old line.
5. Reflect the change in one line: "So then it was X, and now it is Y." Never say what the change means. Record only the meaning the owner gives.

A reframe in the mindset lens comes back as: "On <date> you wrote '<reframe>'. How much do you believe it now?"

### Seeing growth

- **The growth exercises read the past first.** "Recent change" and "Recent growth" (story stage, and W7 in the work track) start from the owner's own older and newer answers. They ask only about what those answers do not cover.
- **A note in Me shows an older answer under its newer one,** so the owner reads the two together.
- **The Timeline in Me** lists all the answers from all the notes in Me, newest first. An older answer sits under its newer one. The one way in is "View timeline" at the top of Me. It is a view. The brain writes no report about the owner.

**The mock is the spec for the look and the texts:** K1, "Approved/Timeline in Me" in Storybook, `app/src/mocks/growth.stories.tsx`. The owner said yes with the name Timeline on 2026-12-26, and wants it to match the other Timelines. The rest of this section holds what the mock cannot show.

**The answers route (step N8a).** The save adds `· revisits <id> · changed` or `· held` to a new line. The `id` is a hash of the old line (`lineId()` in `engine/src/intake/look-back.ts`). `GET /api/changes` gives single lines with no tie between two lines, so this needs its own route: `GET /api/intake/answers`, for the app only (`mcp: false`).

```ts
interface AnswersReply {
  notes: { path: string; title: string; answers: Answer[] }[];
}
interface AnswerLine {
  id: string;
  date: string;
  text: string;
  quote?: string;
  raw?: string;
}
interface Answer {
  newest: AnswerLine;
  older: AnswerLine[];
}
```

- `text` has no marks: no `revisits`, `changed`, `held`, `work`, `hard` or `by`, and no `[raw]` link. `quote` is the "In their words" line. `raw` is the path of the raw talk.
- Lines tied by `revisits` are one `Answer`, also when a later answer has its own later answer. `newest` is the last of them. `older` holds the others, from the newest to the oldest. A line with no tie has an empty `older`.
- `answers` goes from the newest to the oldest, by the date of `newest`. For two lines of one day, the lower line in the file is the newer one.
- If the old line is gone, the new line is an answer of its own.
- The reply does not say if an answer changed, held or is settled, because K1 does not show it.

Done when, with tests in `engine/test/look-back.test.ts`: a line with no tie, a changed line, a held line, a chain of three, two lines of one day and a missing old line each give the correct reply. An agent token gets status 403.

**The Timeline page (step N8b).** It is `/timeline/me`. Add it to `app/src/screens/timeline/` as its own part. Use the parts and the states of the Timeline of a subject (`timeline.tsx`, `lib/notes/timeline.ts`).

- The row in Me is `TimelineLink` at the top of `screens/brain/folder-view.tsx`, for the folder `me` only. With no note in Me, the row does not show. A note of the type `Lens` shows no `TimelineLink`, so there is one way in.
- Each `Answer` of the route is one entry, also with an empty `older`. A held answer shows as a changed one does.
- The date of `newest` sets the order and the month.
- A tap opens the note in Me. There is no Edit and no Delete, because an old answer never changes.
- With no answers yet, the page shows `TimelineIllustration` (`components/illustration/`). The empty Me folder shows it too.
- Offline and on an error, the page shows `OfflineIllustration` or `ErrorIllustration` with "Try again" (`copy.states.tryAgain`) and the round arrow. The error text is `copy.ask.timelineFailed`.

Done when, with tests in `app/test/screens/timeline/`: the entries show newest first, an answer with no later answer shows, an older answer shows under its newer one, a tap opens the note, and the empty, offline and error pages show, each with its drawing.

**The raw talk (step N8d).** Each answer links to its raw talk in `sources/intake/`. Today the link opens an error, because `safeNotePath()` in `engine/src/interface/server-context.ts` answers 403 for `sources/`. `GET /api/notes/` must give a file in `sources/intake/` to the owner's devices. An agent token still gets 403, and no route writes there, because a raw talk is never edited ([me-and-intake.md](../intent/me-and-intake.md)). The app opens the talk on the note page, with no options menu, no rename and no edit on tap. The other folders in `sources/` stay closed.

Done when: engine tests show the talk for a device, 403 for an agent token, 403 for a write and 403 for another folder in `sources/`. An app test in `app/test/screens/note/` shows the talk with no menu and no edit.

**The note in Me (step N8c).** `screens/note/note-read.tsx` shows the answers of the route in place of the `# Intake log` section, for a note of the type `Lens`. K1 shows only the answers on this page. All other sections stay as they are today, also "What we know" and the open questions.

- Offline, on an error and while it loads, the section shows as it does today.
- K1 does not show the quote and the link to the raw talk, but both must stay ([me-and-intake.md](../intent/me-and-intake.md) aim 5). They keep the place that they have on the note page today. The link "raw" is at the end of the text of its answer. The quote is a line of its own, directly under its answer, and starts with "In their words". An older answer keeps its own link and quote.
- A tap on an answer does nothing. To change the file, the owner uses Edit in the options menu.

Done when, with tests in `app/test/screens/note/`: an older answer shows under its newer one, the quote and the link show with their own answer, the link opens the raw talk, no line shows `revisits` or an id, and the section of today shows offline.

### Limits

- Never a prompt or a nag. Nothing comes back unless the owner is in an intake.
- Never a score of growth. Never "you have grown".
- A hard line never comes back on its own.
- The helper finds contradictions and shifts. It never names them as good or bad.

## Self track: where each exercise goes

Each exercise joins an existing stage as a branch. Counts from the workbook (8 people, 8 moments) are a ceiling, not a target. Stop when two answers add nothing new.

The second and third workbook batches (deeper values, the vision in stage 10, and twelve short exercises) are in [intake-exercises.md](intake-exercises.md).

| Workbook exercise        | Stage            | Lens          | How the helper asks                                                                                                   |
| ------------------------ | ---------------- | ------------- | --------------------------------------------------------------------------------------------------------------------- |
| Life now, in brief       | 2 Now            | now           | "If you wrote a short overview of your life right now, what would you put in it?"                                     |
| Three defining traits    | 2 Now            | identity      | "Three words for who you are right now? Do you live in line with each one?"                                           |
| Roots of identity        | 4 People         | people        | "Who shaped how you see yourself, for good or bad?" Up to 8. Per person: what they gave, what it cost                 |
| Moments of authenticity  | 6 Values         | values        | Opens the stage already. Add: up to 8 moments, what and with whom, and the times they held back                       |
| What fulfilment means    | 6 Values         | values        | Per area the owner rated in Now: "What would feeling fulfilled look like here?"                                       |
| Connecting the dots      | 8 Story          | story         | Per chapter: the key event and what it changed, hard or good                                                          |
| Three life lessons       | 8 Story          | story         | "Three lessons life taught you so far? How does each show up now?"                                                    |
| Recent change            | 8 Story          | story         | "What did you want 5 years ago? What do you want now? What does the change tell you?"                                 |
| Recent growth            | 8 Story          | story         | Four parts: good changes, hard things, wins, inner work                                                               |
| Role of fear             | 10 Future        | future        | List fears and wants. Then: "Where does a fear sit right next to a want?" Follow the overlap                          |
| Beyond limits            | 10 Future        | future        | "If fear and other people's opinions did not count, what would you do, be and have?"                                  |
| Mapping mindset          | 11 Mindset (new) | mindset (new) | "What thoughts come up most about yourself and your life?" Sort into ones that open things up and ones that hold back |
| Thought patterns         | 11 Mindset       | mindset       | What sets off the hard thoughts, what sparks the good ones, common themes, how they change mood and action            |
| Reframe limiting beliefs | 11 Mindset       | mindset       | Per belief: "Do you know where that started?" Then: "How would you say it now, in a way you believe?"                 |

Profile moves from stage 11 to 12. It now reads the mindset lens too.

## The mindset lens (new)

| Field       | Value                                                                                                                |
| ----------- | -------------------------------------------------------------------------------------------------------------------- |
| slug        | `mindset`                                                                                                            |
| title       | Mindset                                                                                                              |
| description | The thoughts that come up most, what sets them off, and the beliefs I am rewriting.                                  |
| privacy     | `headline` by default, like wellbeing and identity                                                                   |
| boundary    | Thoughts and beliefs. How the body and mood feel goes in wellbeing. To-dos for change go in `areas/sense-of-self.md` |

Line format for a reframe: `belief → reframe · from: <origin, only if the owner named one>`.

Care rules for this lens:

- The owner writes the reframe. The helper never offers one first. If the owner is stuck, the helper can give the shape ("I am … and …"), never the words.
- The helper never names a belief as limiting. The owner sorts their own thoughts.
- Origin is the owner's link only (the existing "Do you see a link?" rule). No "this is because of".
- A belief tied to trauma or self-worth gets the low-point rule: headline only, unless they say more. No check before the save.
- Not therapy. A belief that keeps coming back with distress points to care: suggest a therapist and save it as a to-do.

## Lines from the work track

Work answers go in the same lenses with a `· work` mark (one fact, one home). Work stages use `work-` keys (W1 to W11). Both tracks share the mindset lens.

## Engine changes

Steps are in [roadmap/intake-tracks.md](../roadmap/intake-tracks.md).
