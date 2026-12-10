import type { Meta, StoryObj } from "@storybook/react-vite";
import { ArrowClockwiseIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { List } from "@/components/list/list.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { TimelineEntry } from "@/components/timeline-entry/timeline-entry.tsx";
import { TodoRow } from "@/components/todo-row/todo-row.tsx";
import { WizardStep } from "@/components/wizard-step/wizard-step.tsx";
import { KeepRow } from "@/screens/check/keep-row.tsx";
import { copy } from "@/content/index.ts";

const TODOS = [
  {
    text: "Finish chapter 4 of the dragon story",
    place: copy.found.newSubject("Fanfiction"),
    check: false,
  },
  { text: "Pack the kitchen boxes", place: "Moving out", check: false },
  { text: "Sort the hall closet", place: "Home", check: true },
];

const NOTES = [
  { text: "I tend to be pretty hard on myself", place: copy.found.newSubject("Mindset") },
  { text: "I write best late at night", place: copy.found.newSubject("Fanfiction") },
];

function none() {}

function CheckNewMock() {
  return (
    <WizardStep
      title={copy.inbox.sortTitle}
      step={0}
      count={1}
      stepLabel=""
      question="Add 3 new to-dos and 2 notes?"
      hint="Found in your answer to “What are you working on?”, December 10. Each goes to the subject shown."
      action={
        <Button variant="secondary" icon={ArrowClockwiseIcon} onClick={none}>
          {copy.found.readAgain}
        </Button>
      }
      backLabel="Back"
      nextLabel="Add 5 to your brain"
      onClose={none}
      onNext={none}
    >
      <section>
        <SectionHeader title={copy.found.sections.todo} count={TODOS.length} as="h3" />
        <List variant="plain">
          {TODOS.map((t) => (
            <KeepRow key={t.text} label={copy.found.keep(t.text)} kept onToggle={none}>
              <TodoRow
                title={t.text}
                tag={t.place}
                check={t.check}
                checkLabel={copy.found.unsure}
                onOpen={none}
              />
            </KeepRow>
          ))}
        </List>
      </section>
      <section>
        <SectionHeader title={copy.found.sections.note} count={NOTES.length} as="h3" />
        <List variant="plain">
          {NOTES.map((n) => (
            <KeepRow key={n.text} label={copy.found.keep(n.text)} kept onToggle={none}>
              <TimelineEntry
                date="2026-12-10"
                dateLabel="Dec 10"
                kind={copy.found.noteKind}
                text={n.text}
                about={n.place}
                quote
                onOpen={none}
              />
            </KeepRow>
          ))}
        </List>
      </section>
    </WizardStep>
  );
}

const meta = {
  title: "Mocks/Check new subjects",
  parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const D1NewSubjectsAndReadAgain: Story = {
  name: "D1 New subjects, plain unsure tag, Read again",
  render: () => <CheckNewMock />,
};
