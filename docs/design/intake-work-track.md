# Intake: the work track

The work track is a first intake built around the owner's work. It runs until their work is scoped. Then it hands over to the self track. The track picker and the handover rules live in a separate file. This file covers the work side only.

## Purpose and user

- **User:** an owner who wants the brain to run their work first: clients, projects, career and admin.
- **Purpose:** get every piece of active work into the brain as notes and to-dos. Then learn who the owner is at work, in their own words.
- **Shape:** the same session rules as `SKILL.md`. One open question, reflect and distill, follow one branch, save the rest as threads. Stop, skip and redact work the same.
- **Spirit, from the owner's source notes:** stay curious, chase threads and come back to them, follow your gut. Raw and honest beats polished. Who you are at work is never finished. Views shift, and the intake records the shift.

## Stages

Stage keys start with `work-` so `stages_done` keeps the two tracks apart. Stage 0 is shared with the self track.

| Stage | Saves to | Starts with | Branches to watch |
| --- | --- | --- | --- |
| 0 setup | `.brain/settings.json` | The shared set up, then the track choice. | Privacy per lens. Names, pronouns, stop word. Their words for their job and their work ("freelancer", "studio", "day job"). |
| W1 work dump | to-dos in areas | "What is on your plate at work? Type anything, one per line." | Joggers below. Stop when two areas in a row give nothing new. |
| W2 work map | `areas/`, `projects/`, `people/`, `groups/` | "What are all the hats you wear for work right now?" | Per role: clients, projects, commitments. Who waits on you, who you wait on. Each client or project gets a note with the owner's part and one next to-do. |
| W3 work day | `day` | "Walk me through your last work day, from the first message." | Per part: where, with whom, energy 1 to 5. Deep work vs messages. Where work ends and rest starts. Best and worst hours. |
| W4 work people | `people` | "Who shaped how you work? Think of eight: bosses, mentors, clients, peers." | Good and hard ones both. What each taught, by example or by warning. Who still matters outside work (see Handover). |
| W5 flow moments | `values` | "Tell me about a time at work you felt fully yourself." Aim for eight. | What they did, with whom. Hard ones too: times they held back. What the good ones share. |
| W6 values and strengths | `values` | "What do people come to you for at work?" | Pick and rank 5 work values from `resources/values-list.md`. Three traits at work, and whether the work lets them live by them. |
| W7 career story | `story` | "If your work life were chapters, what would they be?" | Key events, hard and good, linked to now. Three work lessons and how each shaped them. Aims five years ago vs now. Recent growth: wins, hard parts, inner work. Read the owner's older `· work` lines first and ask only about gaps (see "Looking back" in [intake-tracks.md](intake-tracks.md)). |
| W8 fear and desire | `future` | "What are your biggest fears about work? Your biggest wishes?" | Two lists, then where they overlap. Go deep on the overlap only. |
| W9 work mindset | `mindset` | "What do you tell yourself about your work on a hard day? On a good day?" | Sort thoughts into ones that open doors and ones that limit. What sets each off, common themes, how they move actions and mood. For a limiting one: where it started (person, event, time). The owner writes the reframe. |
| W10 work future | `future` | "Picture your work a year from now, going well. What do you see?" Then 5 years. | Beyond limits: with no fear and no one else's hopes, what would you do, be and have? Career steps and project ideas go to `areas/career.md`, `goals/` and `projects/`, never the lens. |
| W11 work scoped | `.brain/settings.json` | Read back the work map and the lens lines with `· work`. | Run the check below. Then hand over to the self track. |

W3 to W10 can run in any order after W2. W7 and W9 go late on purpose: they need trust.

### Work dump joggers

client-work: anyone waiting on you, anything late, anything you dread opening? business-admin: invoices, taxes, contracts, insurance, tools you pay for? career: portfolio, next contracts, a raise, learning? personal-projects: side projects, ideas that keep coming back? money: income gaps, rates, who owes you? general: tech, email, files you cannot find?

## Where answers land

**Choice: reuse the existing lenses and mark each work line `· work`. No new lens.** Reason: a value, a fear or a person is one fact whether it shows at work or at home. A `work` lens would give it two homes and make the self track ask twice.

| Answer | Goes to | Never to |
| --- | --- | --- |
| Clients, projects, roles, commitments | `projects/`, `groups/` (every business, and a solo client's work with the owner), `people/` (a thin note for a work-only contact; see the rule in `starter/.claude/rules/notes.md`), with a to-do in `areas/client-work.md` or the project | A lens |
| Admin, money, career to-dos | `areas/business-admin.md`, `areas/money.md`, `areas/career.md` | A lens |
| A fact about a client or colleague | That subject's note (`brain intake fact`) | `people` lens |
| Work day patterns, energy | `day` · work | Areas |
| Who shaped how they work, energy at work | `people` · work | Areas |
| Flow moments, work values, strengths, traits | `values` · work | Areas |
| Career chapters, lessons, aims then and now | `story` · work | `areas/career.md` |
| Fears and wishes at work, the 1 and 5 year picture | `future` · work | Goals stay goal ideas for the owner's yes |
| Thoughts, triggers, origins, reframes | `mindset` · work (starts at headline; see [intake-tracks.md](intake-tracks.md)) | Any area |

## Work is scoped when

The check runs at W11. Each line is checkable from the notes. A line the owner skips counts as walked.

1. Every active client and project named in W1 and W2 has a note with the owner's part (`role`) and at least one open to-do, or is marked `waiting` with who it waits on.
2. Each work area (client-work, business-admin, career, personal-projects, money) has had its joggers asked.
3. No W1 dump line is left without a home: each is a to-do, a note, a thread or a skip.
4. `values` holds at least three ranked work values and one answer to "what do people come to you for".
5. W3 has one real work day on record.
6. W8 has at least one fear and one wish, or a skip.
7. The owner says yes to "Does this cover your work for now?"

Then run `brain intake done work-scoped`.

## Handover to the self track

The work track leaves its lines in the shared lenses. The self track reads them first and asks only about the gaps.

| Work stage | Seeds self stage | The self track then |
| --- | --- | --- |
| W2 work map | 5 context (work and income) | Skips work and income. Asks home, city, care, admin. |
| W3 work day | 3 a real day | Asks only about the hours outside work. |
| W4 work people | 4 people | Starts from the people flagged "matters outside work". |
| W5, W6 | 6 values | Asks "Is this true outside work too?" and ranks life values from there. |
| W7 career story | 8 story | Uses work chapters as a frame. Asks what else was going on. |
| W8 fears not only about work | 10 future | Opens a thread per fear the owner says reaches past work. |
| W9 mindset | 11 mindset | Asks whether the same thoughts show up at home. |
| W10 work future | 10 future | Asks the rest of life in 1 and 5 years. |

**If the self track ran first,** the work track skips or trims:
- W3, if `day` already covers a work day. Ask only what changed.
- W4, if `people` already names work people. Ask only "Who shaped how you work?"
- W6, if `values` is ranked. Ask "Which of these show most at work?"
- W8 and W10, if `future` covers work. Ask only the overlap and the work steps.
- W1 and W2 never skip. They file work the self track does not reach.

## Care at work

All `SKILL.md` care rules apply. These add to them.

- **No diagnosing.** Never name burnout, impostor feelings or any label. Ask "Do you see a link?" Record only links they make.
- **Reframes are the owner's words only.** The helper may show the source example as an example of the shape. It never writes or suggests the owner's own reframe.
- **Hard work memories:** a firing, a layoff, a bad boss, burnout. Save it like any answer, with no check first. Let them name it in a few words. Headline only unless they say more.
- **Never judge career choices.** No "you should charge more", no "that client sounds bad". Reflect, do not rate.
- **Money and rates** are facts in `areas/money.md`, never a measure of worth in a lens.
- **Bosses and clients are real people.** A hard feeling about one goes in that person's note, in the owner's phrases, per `brain.md`.
- If work stress points to care, suggest a doctor or therapist and save it as a to-do.

## Engine changes for the roadmap

1. `STAGES` per track: a `track: "self" | "work"` field on each stage, with `work-` keys for W1 to W11. Stage 0 stays shared.
2. `track` and `tracks_done` in `.brain/settings.json`. Stage 0 writes the first track.
3. `brain intake save --frame work`: adds `· work` to the lens line so lines can be found and filtered.
4. `brain intake status` shows the track, the next stage in it, and the W11 check lines with ticks.
5. `brain intake done work-scoped` runs the check and lists what is missing instead of marking it done.
6. `findStage` accepts `W3` and `work-day`. The bare number stays the self track.
7. `stages.md` in `starter/` gets a work track table, or a sibling `stages-work.md` that `SKILL.md` points to.
8. The app's intake screen shows the track name and its stage list.
