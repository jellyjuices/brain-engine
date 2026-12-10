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

const MOVE_OUT = "Move out";

const TODOS = [
  { text: MOVE_OUT, place: "Home", repeat: undefined },
  { text: "Pack the kitchen boxes", place: "Home", repeat: "Pack the kitchen" },
];

const NOTES = [
  { text: "Really the only thing that comes to mind is moving out", repeat: MOVE_OUT },
  { text: "I would rather just move out and it would raise it much higher", repeat: MOVE_OUT },
];

function none() {}

function CheckRepeatsMock() {
  return (
    <WizardStep
      title={copy.inbox.sortTitle}
      step={0}
      count={1}
      stepLabel=""
      question="Add 2 new to-dos and 2 notes?"
      hint="Found in your answer to “What would make home feel better?”, December 10. Each goes to the subject shown."
      action={
        <Button variant="secondary" icon={ArrowClockwiseIcon} onClick={none}>
          {copy.found.readAgain}
        </Button>
      }
      backLabel="Back"
      nextLabel="Add 1 to Home"
      onClose={none}
      onNext={none}
    >
      <section>
        <SectionHeader title={copy.found.sections.todo} count={1} as="h3" />
        <List variant="plain">
          {TODOS.map((t) => (
            <KeepRow key={t.text} label={copy.found.keep(t.text)} kept={!t.repeat} onToggle={none}>
              <TodoRow
                title={t.text}
                tag={t.place}
                check={!!t.repeat}
                checkLabel={t.repeat && copy.found.repeat(t.repeat)}
                onOpen={none}
              />
            </KeepRow>
          ))}
        </List>
      </section>
      <section>
        <SectionHeader title={copy.found.sections.note} count={0} as="h3" />
        <List variant="plain">
          {NOTES.map((n) => (
            <KeepRow key={n.text} label={copy.found.keep(n.text)} kept={false} onToggle={none}>
              <TimelineEntry
                date="2026-12-10"
                dateLabel="Dec 10"
                kind={copy.found.noteKind}
                text={n.text}
                about="Home"
                quote
                before={copy.found.repeat(n.repeat)}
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
  title: "Mocks/Check repeats",
  parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const E1RepeatsUnticked: Story = {
  name: "E1 Repeats show unticked with what they look like",
  render: () => <CheckRepeatsMock />,
};
