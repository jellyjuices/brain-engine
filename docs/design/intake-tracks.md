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

The owner approved mock J1 on 2026-12-26 (`app/src/mocks/intake-track.stories.tsx`). The mock is the source for the look.

- The screen is always dark, so an intake feels like its own place. `theme-color` in `app/index.html` needs a dark value while it is open.
- A progress bar and one subheading show the current phase only. No list of phases, no "what is next".
- One question at a time, set as text. It is not on a card, because a card looks like a button.
- The answer box has the same formatting tools as the other boxes.
- Skip is on the left. Next is on the same line and fills the rest.
- Done is at the top right. It ends the session at any time. It finishes a recording first.

## Handoff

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

- **The growth exercises read the past first.** "Recent change" and "Recent growth" (story stage, and W7 in the work track) start from the owner's own then-and-now pairs. They ask only about what the pairs do not cover.
- **A lens note shows pairs together.** A line that revisits another shows under it, so the owner reads then and now side by side.
- **A Timeline in Me** lists every changed pair, newest first, across all lenses (mock K1; the owner said yes with this name, 2026-12-26). It looks like and opens like the Timeline of a subject. It is a view, not a report the brain writes about them.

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
