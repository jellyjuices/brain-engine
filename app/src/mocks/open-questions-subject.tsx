import { useState } from "react";
import { ChatCircleTextIcon, CheckIcon, TrashIcon } from "@phosphor-icons/react";
import { List } from "@/components/list/list.tsx";
import { MenuGroups } from "@/components/list/menu-groups.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { openSheet } from "@/components/sheet/open-sheet.tsx";
import { TimelineEntry } from "@/components/timeline-entry/timeline-entry.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import {
  NOW,
  SUBJECT,
  SUBJECT_QUESTIONS,
  WORDS,
  type OpenQuestion,
} from "./open-questions-data.ts";
import { IntakeMock } from "./open-questions-intake.tsx";

type Pick = "answer" | "done" | "delete";

interface Answered {
  id: string;
  text: string;
}

function pickFor(q: OpenQuestion): Promise<Pick | null> {
  return openSheet<Pick>(q.text, (finish) => (
    <MenuGroups
      groups={[
        [
          {
            id: "answer",
            icon: ChatCircleTextIcon,
            title: WORDS.answerIntake,
            variant: "primary",
            chevron: true,
            onClick: () => finish("answer"),
          },
        ],
        [{ id: "done", icon: CheckIcon, title: WORDS.markDone, onClick: () => finish("done") }],
        [
          {
            id: "delete",
            icon: TrashIcon,
            title: WORDS.delete,
            variant: "danger",
            onClick: () => finish("delete"),
          },
        ],
      ]}
    />
  ));
}

export function SubjectMock() {
  const [open, setOpen] = useState(SUBJECT_QUESTIONS);
  const [answered, setAnswered] = useState<Answered[]>([]);
  const [asking, setAsking] = useState<OpenQuestion | null>(null);
  function close(id: string) {
    setOpen((all) => all.filter((q) => q.id !== id));
  }

  async function tap(q: OpenQuestion) {
    const pick = await pickFor(q);
    if (pick === "answer") setAsking(q);
    if (pick === "done" || pick === "delete") close(q.id);
    if (pick === "done") toast(WORDS.doneToast);
  }

  if (asking)
    return (
      <IntakeMock
        queue={[{ question: asking.text, openFrom: SUBJECT }]}
        onBack={() => setAsking(null)}
        onAnswered={(_q, answer) => {
          close(asking.id);
          setAnswered((all) => [
            { id: asking.id, text: answer || WORDS.closedNote(asking.text) },
            ...all,
          ]);
          setAsking(null);
        }}
      />
    );

  return (
    <div style={{ padding: "0 var(--layout-gutter)", minHeight: "100dvh" }}>
      <PageHeader title={SUBJECT} glow={false} />
      <SectionHeader title={WORDS.questions} count={open.length} as="h3" />
      <List variant="plain">
        {open.map((q) => (
          <TimelineEntry
            key={q.id}
            date={q.date}
            dateLabel={q.dateLabel}
            kind={WORDS.open}
            text={q.text}
            areas={["home"]}
            onOpen={() => void tap(q)}
          />
        ))}
      </List>
      <SectionHeader title={WORDS.notes} count={answered.length + 1} as="h3" />
      <List variant="plain">
        {answered.map((a) => (
          <TimelineEntry
            key={a.id}
            date={NOW}
            dateLabel="Dec 10"
            kind={WORDS.note}
            text={a.text}
            areas={["home"]}
          />
        ))}
        <TimelineEntry
          date="2026-11-28"
          dateLabel="Nov 28"
          kind="feeling"
          text="I feel calm when I work on the shed"
          areas={["home"]}
          quote
        />
      </List>
    </div>
  );
}
