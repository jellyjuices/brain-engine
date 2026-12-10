import { useState } from "react";
import { List } from "@/components/list/list.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { TimelineEntry } from "@/components/timeline-entry/timeline-entry.tsx";
import { TodoRow } from "@/components/todo-row/todo-row.tsx";
import { WizardStep } from "@/components/wizard-step/wizard-step.tsx";
import { KeepRow } from "@/screens/check/keep-row.tsx";
import {
  FOUND_NOTE,
  FOUND_QUESTIONS,
  FOUND_TODOS,
  NOW,
  SUBJECT,
  WORDS,
} from "./open-questions-data.ts";

function none() {}

export function CheckMock() {
  const [removed, setRemoved] = useState<string[]>([]);
  function kept(id: string) {
    return !removed.includes(id);
  }
  function toggle(id: string) {
    setRemoved((all) => (all.includes(id) ? all.filter((r) => r !== id) : [...all, id]));
  }
  function count(list: { id: string }[]) {
    return list.filter((i) => kept(i.id)).length;
  }
  const ids = [...FOUND_TODOS, ...FOUND_QUESTIONS, FOUND_NOTE].map((i) => i.id);
  return (
    <WizardStep
      title={WORDS.sortTitle}
      step={0}
      count={1}
      stepLabel=""
      question={WORDS.addAll}
      hint={WORDS.hint}
      backLabel="Back"
      nextLabel={WORDS.addButton(ids.filter(kept).length)}
      onClose={none}
      onNext={none}
    >
      <section>
        <SectionHeader title={WORDS.todos} count={count(FOUND_TODOS)} as="h3" />
        <List variant="plain">
          {FOUND_TODOS.map((t) => (
            <KeepRow
              key={t.id}
              label={WORDS.keep(t.text)}
              kept={kept(t.id)}
              onToggle={() => toggle(t.id)}
            >
              <TodoRow
                title={t.text}
                tag={SUBJECT}
                areas={["home"]}
                {...(t.goal && { goal: t.goal, goalAreas: ["home"] })}
                {...(t.when && { when: { label: t.when, status: "due" as const } })}
                onOpen={none}
              />
            </KeepRow>
          ))}
        </List>
      </section>
      <section>
        <SectionHeader title={WORDS.questions} count={count(FOUND_QUESTIONS)} as="h3" />
        <List variant="plain">
          {FOUND_QUESTIONS.map((q) => (
            <KeepRow
              key={q.id}
              label={WORDS.keep(q.text)}
              kept={kept(q.id)}
              onToggle={() => toggle(q.id)}
            >
              <TimelineEntry
                date={q.date}
                dateLabel={q.dateLabel}
                kind={WORDS.open}
                text={q.text}
                about={SUBJECT}
                areas={["home"]}
                onOpen={none}
              />
            </KeepRow>
          ))}
        </List>
      </section>
      <section>
        <SectionHeader title={WORDS.notes} count={count([FOUND_NOTE])} as="h3" />
        <List variant="plain">
          <KeepRow
            label={WORDS.keep(FOUND_NOTE.text)}
            kept={kept(FOUND_NOTE.id)}
            onToggle={() => toggle(FOUND_NOTE.id)}
          >
            <TimelineEntry
              date={NOW}
              dateLabel="Dec 10"
              kind={WORDS.note}
              text={FOUND_NOTE.text}
              about={SUBJECT}
              areas={["home"]}
              quote
              onOpen={none}
            />
          </KeepRow>
        </List>
      </section>
    </WizardStep>
  );
}
