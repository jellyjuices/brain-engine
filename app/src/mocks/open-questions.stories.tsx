import type { Meta, StoryObj } from "@storybook/react-vite";
import { CheckMock } from "./open-questions-check.tsx";
import { ASKED, FOUND_QUESTIONS, NEXT_ASKED, SUBJECT } from "./open-questions-data.ts";
import { IntakeMock } from "./open-questions-intake.tsx";
import { SubjectMock } from "./open-questions-subject.tsx";

const meta = {
  title: "Mocks/Open questions",
  parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const A1CheckScreen: Story = {
  name: "A1 Check screen with open questions and goal to-dos",
  render: () => <CheckMock />,
};

export const B1SubjectPage: Story = {
  name: "B1 Open questions on a subject page",
  render: () => <SubjectMock />,
};

export const C1IntakeAsksBack: Story = {
  name: "C1 Intake asks an open question back",
  render: () => (
    <IntakeMock
      queue={[
        { question: ASKED },
        { question: FOUND_QUESTIONS[0]?.text ?? "", openFrom: SUBJECT },
        { question: NEXT_ASKED },
      ]}
    />
  ),
};
