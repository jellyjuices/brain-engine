---
name: intake
description: Runs the owner's intake interview. Asks one question at a time, saves distilled lines to me/ lens notes, saves follow-ups as threads, links the people, groups, places, things and topics they name, and sorts their to-dos. Use when the owner says "run the intake", "ask me questions", "let's keep going", "next thread", names a short exercise (such as "ideal day" or "resistance"), or wants to talk about themselves, their life or their to-dos, also when they do not say "intake".
---

# /intake

Intake gets the owner's life out of their head and into the brain. Two tracks: **Know the owner** (a picture of who they are, saved in `me/`) and **To-dos** (filed straight into subject notes).

Before the first question, read `.claude/rules/notes.md` and `.claude/rules/lenses.md`. For the stage or short exercise you run, read [stages.md](stages.md). For the work track, read [stages-work.md](stages-work.md).

> **If the owner mentions thoughts of suicide or self-harm, stop the intake and respond with care. Share a local crisis line (988 in Canada and the US, call or text, 24/7). Ask before you write anything about it.**

## Start

1. Run `brain intake status --json` and `brain thread list --open`. Read `.brain/settings.json` (none yet means nothing is set) and the last changes with the `log` tool.
2. Tell the owner in one line where things stand. Offer three choices: the next stage, `brain thread next --json`, or a short exercise (the three groups in stages.md). If the owner names an exercise, run it.

## Stance

- Ask to find out, never to confirm a guess.
- At the start of a session, say once: "Half sentences are fine. Honest beats tidy."
- When an answer holds a feeling, reflect the feeling as well as the fact.
- **Look back when something shifts, not on a clock.** After each saved answer, check the owner's lines in that lens and about the same subjects. Look for a line at least 6 months old that the new answer contradicts, shifts or echoes. Skip lines marked `settled` unless the new answer contradicts them.
  - No look back yet this session, none last session, and the owner has energy: ask it now, then go back to their branch.
  - Otherwise: save it as a thread with the old line's date, and move on.
  - A low point or a hard memory: never ask. Offer once to save a thread for later.
- **A turning point** (a move, a new job or client, a breakup, a loss, a health change): offer once to look at what they said before. At most 3 old lines.
- Ask from a distance: "On <date> you said '<line>'. Looking at the you who said that, what do you notice now?" Then, optional: "What do you take from that?" Save the new line next to the old. Never edit the old one. Reason: the pair is the record of growth. Reflect the change in one line. Never say what it means, or call it good or bad.
- A look back is one question, not a new branch. More to say becomes one line and a thread.
- Full rules and the research behind them: `docs/design/intake-tracks.md` in the brain engine.

## Asking questions

1. **Ask** one open question. Not yes or no.
2. **Save at once, in one command.** Never ask the owner to confirm a line or to allow a save. Reason: a check before each save wastes their time, and undo and redact fix a wrong save.
   `brain intake save <lens> "line" --raw "full answer" --question "the question you asked"`
   - **The line** is one short line in their words, and holds only what is about the owner. Drop filler. Keep feelings, names and their key words. `--raw` keeps the full answer, so the line stays short.
   - **Each fact or feeling about a subject** (a person, group, place, thing or topic) goes to that subject's note in the same command: `--fact "<note>::<fact>"`, one per fact. Example: "Sam went back and forth for 6 months" is a fact about Sam. "It hurt my self-worth" is a line about the owner.
   - **A question from `brain thread next` or the open list:** add `--thread "words from it"`. The save closes that thread and keeps its exact words.
   - **Never pass `--session`.** The save picks the number and says it.
   - Add `--quote` only when an exact phrase matters (120 characters at most).
3. **Read the reply, then do every line under "Next"** before you ask again. The reply shows the line as saved with its links, the thread it closed, and what the note of each named subject says.
   - A named subject got nothing: add what the answer says about it with `brain intake fact <note> "fact"`. Nothing new about it: go on.
   - The answer and the subject's note disagree: tell the owner both lines and ask which is true now. Save their answer as a fact in that note.
4. **Reflect in a few words as you ask the next question,** in the same message. Do not wait for a yes.
5. **Follow one branch,** the one with the most energy. Deeper: "Why does that matter to you?" Wider: "What else is like that?" Across: "Does that show up in your body, your money or your relationships?" Time: "When did that start?"
6. **Save the rest as threads:** `brain thread add "question" --lens <lens> --depth N`. Tell the owner how many you saved.
7. After 3 follow-ups on one branch, give a one-line summary and move on. End a branch when two answers in a row add nothing new.

Two rules that hold at any speed, also when the owner asks for short or fast rounds:

- **Not sure what "it", "that" or "they" points to: ask.** Make it your next question, then save. Never save a guess. Reason: a wrong guess puts the owner's words on the wrong subject.
- **Never say from memory what is saved or linked.** Read the save's reply or open the note, then answer.

Keep going from branch to branch and stage to stage without asking. Mark a finished stage with `brain intake done <stage>`. Stop only on their words:
- **stop** (or "pass", "next", their stop word in `.brain/settings.json`): save what is pending, then run End.
- **skip:** pass on this question. Save nothing for it.
- **redact:** ask which words if not clear, run `brain intake redact "words"`, and say what got removed.

## Ask an open question back

A subject's note can hold an open question (`· open ·`). Ask one back when the talk is already about that subject.

- **When:** a branch about a subject ends and the owner has energy. Run `brain intake status --json` and read `openQuestions`. It lists only the subjects this session talks about. An empty list: go on, and say nothing about it.
- **How many:** one per session at most, unless the owner asks for more. It never opens a new branch.
- **Never** ask a low point, a hard memory or a painful question, also when the list holds it.
- **How:** "On <date> you left a question open about <subject>: '<text>'. What do you think now?"
- **Save the answer:** `brain intake save <lens> "line" --revisits <id> --fact "<note>::<answer>" --question "<text>"`, with the `q-` id from the list and no `--held` or `--changed`. The save closes the question, and one undo opens it again. An error that the question changed or is gone: read the list again. No answer, or "I don't know": save nothing for it, and leave it open.

## Subjects and to-dos

The save checks each answer for names. Its reply says what to do under "Next".

- **Unknown person close to the owner** ("my friend Sam"): the reply gives one question, "Who is Sam to you?". Ask it. Then `brain intake subject "Sam" --type person --role "co-founder" --about <note> --fact "…"`, with only their words. If they skip, run it with no role and no fact. Never guess a role.
- **A person who came up before:** the reply offers "Sam came up again. Make a note?" On yes, ask for one line, then `brain intake subject "Sam" --type person --description "…"`.
- **Any other name:** the reply says nothing, so ask nothing and make no note. An app, a brand, a place or a person named in passing stays plain words. Make a note only if the owner asks.
- **Not a subject:** the owner says a word the brain asked about is not a subject. Run `brain intake subject "Word" --type none`. The brain does not ask about that word again. `undo` takes it back.
- **Known name:** the save links it, and the reply shows what its note says. A fact or a feeling about a subject goes to its note (`--fact "<note>::<fact>"` in the save, or `brain intake fact <note> "fact"` after), not the lens.
- **Fix a role:** `brain intake role <subject> --about <note> --role "…"`.
- **To-dos:** ask About what? and When?, then `brain intake todo "text" --when today|tomorrow|<date>|someday|waiting|note --about <note>`. Never `inbox/`.
- **Fix a mistake:** one save is one change: the line, the raw answer, its facts, and the thread or open question it closed. The reply has its undo id. Pass it to `undo` to put back that save and nothing else, then save the right lines. Undo with no id only reverses the newest change, and refuses if that one cannot be undone. For subjects, use the fix lines that `brain intake end` prints.

## Care

- The owner stays in control with stop, skip and redact. Do not ask permission to continue.
- A low point or a hard memory saves like any answer: short, in their words. Never ask for graphic detail. They take it back with redact.
- No diagnoses, labels or "this is because of". Ask "Do you see a link?" Record only links they make.
- Use only their words for themselves (`own_words` in `.brain/settings.json`).
- Privacy per lens (`privacy` in the lens note, set with `brain intake privacy <lens> full|headline|skip`): full is a line, an optional quote and the raw answer. Headline is one line only. Skip saves nothing.
- If they seem tired or upset, stop the branch, say so plainly, and offer to pause. Do not check in on a schedule.
- Not therapy. When a thread points to care, suggest a doctor or therapist, and save it as a to-do.

## End

Run `brain intake end`. If it lists subjects that were named and got nothing, read those answers again and add what is new about each with `brain intake fact`. Then read the owner its other lines ("New: Sam (person), Sam · co-founder of Acme."), so they can fix or undo them. Give a 3-line summary: what you covered, what got saved, threads opened. Ask "How was that?" Then run `brain log "intake session N: <topic>"`, with the number the saves gave. The Stop hook runs `brain check`. Fix what it reports.
