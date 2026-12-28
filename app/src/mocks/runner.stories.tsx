import type { Meta, StoryObj } from "@storybook/react-vite";
import { RUNNER_SCENARIOS } from "./runner-data.ts";
import { RunnerFlow } from "./runner-flow.tsx";
import { SetupFrame } from "./setup-frame.tsx";

const meta = {
  title: "Mocks/Who runs your intake",
  parameters: { layout: "fullscreen" },
  globals: { viewport: { value: "desktop", isRotated: false } },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const R1 =
  "My pick. The owner picks first, then sets up only that pick. Each page asks one thing. It shows only on the home server, before the first intake. The address and the token are samples.";
const R2 =
  "The pick and its setup are on one page. It saves one tap when a model is found, but the page gets long with Claude, and the setup changes under the pick.";

export const R1TwoSteps: Story = {
  name: "R1 (A) Pick, then set up",
  parameters: { docs: { description: { story: R1 } } },
  render: () => (
    <SetupFrame title="R1 (A) Pick, then set up" about={R1} scenarios={RUNNER_SCENARIOS} wide rail>
      {(scenario) => <RunnerFlow scenario={scenario} layout="steps" />}
    </SetupFrame>
  ),
};

export const R1TwoStepsSmall: Story = {
  name: "R1 (A) Pick, then set up, small window",
  parameters: { docs: { description: { story: R1 } } },
  globals: { viewport: { value: "phone", isRotated: false } },
  render: () => (
    <SetupFrame
      title="R1 (A) Pick, then set up, small window"
      about={R1}
      scenarios={RUNNER_SCENARIOS}
    >
      {(scenario) => <RunnerFlow scenario={scenario} layout="steps" />}
    </SetupFrame>
  ),
};

export const R2OnePage: Story = {
  name: "R2 (B) One page",
  parameters: { docs: { description: { story: R2 } } },
  render: () => (
    <SetupFrame title="R2 (B) One page" about={R2} scenarios={RUNNER_SCENARIOS} wide rail>
      {(scenario) => <RunnerFlow scenario={scenario} layout="onePage" />}
    </SetupFrame>
  ),
};
