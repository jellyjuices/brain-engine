import type { Meta, StoryObj } from "@storybook/react-vite";
import { PAIR_SCENARIOS } from "./pair-data.ts";
import { PairOnePage } from "./pair-one-page.tsx";
import { PairTwoSteps } from "./pair-two-steps.tsx";
import { SetupFrame } from "./setup-frame.tsx";

const meta = {
  title: "Mocks/Pair a device",
  parameters: { layout: "fullscreen" },
  globals: { viewport: { value: "phone", isRotated: false } },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const P1 =
  "My pick. The code and the name are on one page, so a wrong code shows next to the code. This screen takes the place of the unlock screen on a device that is not paired.";
const P2 =
  "The code first, then the name. A QR skips to the name. The code is only checked at the end, so a wrong code sends the owner back a step.";

export const P1OnePage: Story = {
  name: "P1 (A) One page",
  parameters: { docs: { description: { story: P1 } } },
  render: () => (
    <SetupFrame title="P1 (A) One page" about={P1} scenarios={PAIR_SCENARIOS}>
      {(scenario) => <PairOnePage scenario={scenario} guess="My phone" />}
    </SetupFrame>
  ),
};

export const P1OnePageDesktop: Story = {
  name: "P1 (A) One page, desktop",
  parameters: { docs: { description: { story: P1 } } },
  globals: { viewport: { value: "desktop", isRotated: false } },
  render: () => (
    <SetupFrame
      title="P1 (A) One page, desktop"
      about={P1}
      scenarios={PAIR_SCENARIOS.filter((s) => s.value !== "iphone")}
      wide
    >
      {(scenario) => <PairOnePage scenario={scenario} guess="My laptop" />}
    </SetupFrame>
  ),
};

export const P2TwoSteps: Story = {
  name: "P2 (B) Two steps",
  parameters: { docs: { description: { story: P2 } } },
  render: () => (
    <SetupFrame title="P2 (B) Two steps" about={P2} scenarios={PAIR_SCENARIOS}>
      {(scenario) => <PairTwoSteps scenario={scenario} guess="My phone" />}
    </SetupFrame>
  ),
};
