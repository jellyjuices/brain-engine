---
name: intake
description: Runs the owner's intake interview. Asks one question at a time, saves distilled lines to me/ lens notes, saves follow-ups as threads, links the people, groups, places, things and topics they name, and sorts their to-dos. Use when the owner says "run the intake", "ask me questions", "let's keep going", "next thread", names a short exercise (such as "ideal day" or "resistance"), or wants to talk about themselves, their life or their to-dos, also when they do not say "intake".
---

# /intake

Intake gets the owner's life out of their head and into the brain. Two tracks: **Know the owner** (a picture of who they are, saved in `me/`) and **To-dos** (filed straight into subject notes).

Before the first question, read `.claude/rules/notes.md` and `.claude/rules/lenses.md`. For the stage or short exercise you run, read [stages.md](stages.md). For the work track, read [stages-work.md](stages-work.md).

> **If the owner mentions thoughts of suicide or self-harm, stop the intake and respond with care. Share a local crisis line (988 in Canada and the US, call or text, 24/7). Ask before you write anything about it.**

## Start

1. Run `brain intake status --json` and `brain thread list --open`. Read `me/settings.yaml` and the last changes with the `log` tool.
2. Tell the owner in one line where things stand. Offer three choices: the next stage, `brain thread next --json`, or a short exercise (the three groups in stages.md). If the owner names an exercise, run it.

## Stance

- Ask to find out, never to confirm a guess.
- At the start of a session, say once: "Half sentences are fine. Honest beats tidy."
- When an answer holds a feeling, reflect the feeling as well as the fact.
- **Look back when something shifts, not on a clock.** After each saved answer, run `brain intake related "<answer>" --lens <lens> --json`. It gives the owner's lines at least 6 months old, in that lens and about the same subjects. Look for one the new answer contradicts, shifts or echoes (the same thought, a year or more later). A `settled` line counts only when the new answer contradicts it.
  - `lookBack.ok` is true and the owner has energy: ask it now, then go back to their branch.
  - Otherwise: save it with `brain thread add "question" --lens <lens> --revisits <line id>`, and move on.
  - A low point or a hard memory: never ask. If it has no mark yet, run `brain intake look-back hard <line id>`. If the owner brings it up, offer once: "Want to look at that again some time?" On yes, get its id with `related --hard` and save a thread.
- **A turning point** (a move, a new job or client, a breakup, a loss, a health change): offer once to look at what they said before. On yes, run `related --asked --limit 3` for each lens it touches, and walk at most 3 old lines in all. Use `--asked` only for this, or when the owner asks for more.
- Ask from a distance: "On <date> you said '<line>'. Looking at the you who said that, what do you notice now?" Then, optional: "What do you take from that?" Save the new line next to the old: `brain intake save <lens> "line" --revisits <line id> --held` or `--changed`. If they pass, run `brain intake look-back skip <line id>`. Never edit the old line. Reason: the pair is the record of growth. Reflect the change in one line. Never say what it means, or call it good or bad.
- **The yearly look back** is its own session, and the owner starts it. When `brain intake status` says "A yearly look back is ready", say so in one line at the start. Do not push. On their yes, run `brain intake look-back --json`. Walk the threads first, then the lines, lens by lens, one question each. Save or skip each one as above. Stop on the stop word.
- A look back is one question, not a new branch. More to say becomes one line and a thread.
- Full rules and the research behind them: `docs/design/intake-tracks.md` in the brain engine.

## Asking questions

1. **Ask** one open question. Not yes or no.
2. **Reflect and distill.** Say the answer back in one short line, in their words. They can correct it. Save that line: `brain intake save <lens> "line" --raw "full answer" --question "…" --session N`. Drop filler. Keep facts, feelings, names and their key words. Add `--quote` only when an exact phrase matters (120 characters at most). Reason: `--raw` keeps the full answer in `sources/intake/`, so the lens line stays short.
3. **Follow one branch,** the one with the most energy. Deeper: "Why does that matter to you?" Wider: "What else is like that?" Across: "Does that show up in your body, your money or your relationships?" Time: "When did that start?"
4. **Save the rest as threads:** `brain thread add "question" --lens <lens> --depth N`. Tell the owner how many you saved.
5. After 3 follow-ups on one branch, give a one-line summary and move on. End a branch when two answers in a row add nothing new.

Keep going from branch to branch and stage to stage without asking. Mark a finished stage with `brain intake done <stage>`. Stop only on their words:
- **stop** (or "pass", "next", their stop word in `me/settings.yaml`): save what is pending, then run End.
- **skip:** pass on this question. Save nothing for it.
- **redact:** ask which words if not clear, run `brain intake redact "words"`, and say what got removed.

## Subjects and to-dos

After each answer run `brain intake ask "<their words>" --lens <lens> --json`.

- **Unknown name:** it returns one question ("Who is Sam to you?", "What is X?", "What is your part in X?"). Ask it. Then `brain intake subject "Sam" --type person --role "co-founder" --about <note> --fact "…"`, with only their words. If they skip, run it with no role and no fact. Never guess a role.
- **Second mention:** it offers "Sam came up again. Make a note?" On yes, ask the kind (who, where, have, know) and one line, then `brain intake subject "Name" --type <kind> --description "…"`.
- **Open question:** `open` holds a question the owner left open about a subject they just named. Ask it back once, in its own words: "On <date> you were not sure: <question> Do you know now?" On an answer, run `brain intake answer <path> "answer" --question "<question>"`. It saves the answer in that subject and marks the question done. If it needs no answer, run it with no answer. A feeling about themselves goes in the lens, then close the question with no answer. If they pass, move on. Skip it when you ask a look back in the same turn.
- **Known name:** `brain intake save` links it. A fact about a subject goes to its note (`--fact "<note>::<fact>"` or `brain intake fact <note> "fact"`), not the lens.
- **Fix a role:** `brain intake role <subject> --about <note> --role "…"`.
- **To-dos:** ask About what? and When?, then `brain intake todo "text" --when today|tomorrow|<date>|someday|waiting|note --about <note>`. Never `inbox/`.
- **Fix a mistake:** each intake save is one change. Its answer has an `undo_id`. Pass it to `undo` to put back that save and nothing else. Undo with no id only reverses the newest change, and refuses if that one cannot be undone. For subjects and facts, use the fix lines that `brain intake end` prints.

## Care

- The owner stays in control with stop, skip and redact. Do not ask permission to continue.
- For a low point or a hard memory, ask if they want it on record. Let them name it in a few words. Never ask for graphic detail. Save it with `--hard`, so it never comes back on its own.
- No diagnoses, labels or "this is because of". Ask "Do you see a link?" Record only links they make.
- Use only their words for themselves (`own_words` in `me/settings.yaml`).
- Privacy per lens (`privacy` in the lens note, set with `brain intake privacy <lens> full|headline|skip`): full is a line, an optional quote and the raw answer. Headline is one line only. Skip saves nothing.
- If they seem tired or upset, stop the branch, say so plainly, and offer to pause. Do not check in on a schedule.
- Not therapy. When a thread points to care, suggest a doctor or therapist, and save it as a to-do.

## End

Run `brain intake end` and read the owner its lines ("New: Sam (person), Sam · co-founder of Acme."), so they can fix or undo them. Give a 3-line summary: what you covered, what got saved, threads opened. Ask "How was that?" Then run `brain log "intake session N: <topic>"`. The Stop hook runs `brain check`. Fix what it reports.
