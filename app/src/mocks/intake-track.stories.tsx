import type { Meta, StoryObj } from "@storybook/react-vite";
import { INTAKE_SCENARIOS, INTAKE_WORDS } from "./intake-track-data.ts";
import { IntakeLoad, IntakeQuestionFirst, IntakeStagesFirst } from "./intake-track-screen.tsx";
import { ScreenScenario } from "./screen-scenario.tsx";

const meta = {
  title: "Mocks/Intake track",
  parameters: { layout: "fullscreen" },
  globals: { viewport: { value: "phone", isRotated: false } },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const desktop = { viewport: { value: "desktop", isRotated: false } };

export const T1QuestionFirst: Story = {
  name: "T1 (A) The question first",
  parameters: { docs: { description: { story: INTAKE_WORDS.t1Pick } } },
  render: () => (
    <ScreenScenario title={INTAKE_WORDS.t1} pick={INTAKE_WORDS.t1Pick} scenarios={INTAKE_SCENARIOS}>
      {(scenario) => (
        <IntakeLoad scenario={scenario}>
          {(sample) => <IntakeQuestionFirst sample={sample} />}
        </IntakeLoad>
      )}
    </ScreenScenario>
  ),
};

export const T1Desktop: Story = {
  ...T1QuestionFirst,
  name: "T1 (A) on a large screen",
  globals: desktop,
};

export const T2StagesFirst: Story = {
  name: "T2 (B) The stages first",
  parameters: { docs: { description: { story: INTAKE_WORDS.t2Pick } } },
  render: () => (
    <ScreenScenario title={INTAKE_WORDS.t2} pick={INTAKE_WORDS.t2Pick} scenarios={INTAKE_SCENARIOS}>
      {(scenario) => (
        <IntakeLoad scenario={scenario}>
          {(sample) => <IntakeStagesFirst sample={sample} />}
        </IntakeLoad>
      )}
    </ScreenScenario>
  ),
};

export const T2Desktop: Story = {
  ...T2StagesFirst,
  name: "T2 (B) on a large screen",
  globals: desktop,
};
