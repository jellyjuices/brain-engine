import { useState } from "react";
import { parseOpenLine } from "@shared/line/index.ts";
import { Button } from "@/components/button/button.tsx";
import { answerOpenQuestion } from "@/lib/flows/intake/open-question-flow.ts";
import { useGuarded } from "@/hooks/use-guarded.ts";
import { useNotes } from "@/hooks/use-notes.ts";
import { namesAsLinks, namesTyped } from "@/lib/notes/link-names.ts";
import { noteHref, type StoredNote } from "@/lib/notes/model.ts";
import { back } from "@/lib/platform/router.ts";
import { copy } from "@/content/index.ts";
import { IntakeEmpty } from "./intake-empty.tsx";
import { IntakeMoment } from "./intake-moment.tsx";
import { IntakeQuestion } from "./intake-question.tsx";
import { IntakeRoom } from "./intake-room.tsx";
import { useAnswerDraft } from "./use-answer-draft.ts";
import styles from "./intake.module.css";

const ASKED_LIGHT = 0.4;

function withLinks(text: string, path: string, notes: StoredNote[]) {
  return namesAsLinks(text, path, namesTyped(text, notes), notes);
}

export function IntakeAsked({ path, line }: { path: string; line: string }) {
  const notes = useNotes();
  const [place, setPlace] = useState<"asking" | "closing" | "saved">("asking");
  const [ending, setEnding] = useState(false);
  const draft = useAnswerDraft(`intake:${path}\n${line}`);
  const { doing, run } = useGuarded<"next">();
  const { answer } = draft;

  function leave() {
    back(noteHref(path));
  }

  if (!notes || answer === null)
    return (
      <IntakeRoom onDone={leave}>
        <IntakeEmpty kind="loading" what={copy.intake.what} />
      </IntakeRoom>
    );

  const note = notes.find((n) => n.path === path);
  const question = parseOpenLine(line);
  const open = note?.body.split("\n").includes(line);
  if (!note || !question || !(open || answer.trim() || place === "saved"))
    return (
      <IntakeRoom onDone={leave}>
        <IntakeEmpty title={copy.intake.noneTitle} body={copy.line.noRoom} />
      </IntakeRoom>
    );

  async function save(text: string, known: StoredNote[]) {
    await answerOpenQuestion(path, line, withLinks(text, path, known), {
      onSaved() {
        draft.forget();
        setPlace("saved");
      },
      onUndone() {
        draft.type(text);
        setPlace("asking");
      },
    });
  }

  const openSubject = <Button onClick={leave}>{copy.intake.openSubject(note.title)}</Button>;

  if (place === "saved")
    return (
      <IntakeRoom>
        <IntakeMoment key={place} title={copy.intake.askedSaved(note.title)}>
          {openSubject}
        </IntakeMoment>
      </IntakeRoom>
    );

  if (place === "closing")
    return (
      <IntakeRoom>
        <IntakeMoment
          key={place}
          title={copy.intake.askedOpen(note.title)}
          line={answer.trim() ? copy.intake.kept : undefined}
        >
          <Button variant="outlined" onClick={() => setPlace("asking")}>
            {copy.intake.keepGoing}
          </Button>
          {openSubject}
        </IntakeMoment>
      </IntakeRoom>
    );

  return (
    <IntakeRoom
      light={ASKED_LIGHT}
      top={<p className={styles.top}>{copy.line.openFrom(note.title)}</p>}
      onDone={() => setEnding(true)}
    >
      <IntakeQuestion
        question={question.text}
        from={path}
        typed={answer}
        doing={doing}
        ending={ending}
        onEnded={() => {
          setEnding(false);
          setPlace("closing");
        }}
        onType={draft.type}
        onSkip={leave}
        onNext={() => void run(() => save(answer, notes), { key: "next" })}
      />
    </IntakeRoom>
  );
}
