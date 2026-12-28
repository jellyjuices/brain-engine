import type { Meta, StoryObj } from "@storybook/react-vite";
import { GROWTH_SCENARIOS, GROWTH_WORDS } from "./growth-data.ts";
import { GrowthMock } from "./growth-screens.tsx";
import { ScreenScenario } from "./screen-scenario.tsx";

const meta = {
  title: "Mocks/Then and now",
  parameters: { layout: "fullscreen" },
  globals: { viewport: { value: "phone", isRotated: false } },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const desktop = { viewport: { value: "desktop", isRotated: false } };

export const G1TwoLines: Story = {
  name: "G1 (A) Then and now as two lines",
  parameters: { docs: { description: { story: GROWTH_WORDS.g1Pick } } },
  render: () => (
    <ScreenScenario title={GROWTH_WORDS.g1} pick={GROWTH_WORDS.g1Pick} scenarios={GROWTH_SCENARIOS}>
      {(scenario) => <GrowthMock scenario={scenario} look="two-lines" start="growth" />}
    </ScreenScenario>
  ),
};

export const G1Desktop: Story = {
  ...G1TwoLines,
  name: "G1 (A) on a large screen, side by side",
  globals: desktop,
};

export const G2Before: Story = {
  name: "G2 (B) Now, with the old answer small below",
  parameters: { docs: { description: { story: GROWTH_WORDS.g2Pick } } },
  render: () => (
    <ScreenScenario title={GROWTH_WORDS.g2} pick={GROWTH_WORDS.g2Pick} scenarios={GROWTH_SCENARIOS}>
      {(scenario) => <GrowthMock scenario={scenario} look="before" start="growth" />}
    </ScreenScenario>
  ),
};

export const G2Desktop: Story = {
  ...G2Before,
  name: "G2 (B) on a large screen",
  globals: desktop,
};

export const N1LensNote: Story = {
  name: "N1 Lens note",
  parameters: { docs: { description: { story: GROWTH_WORDS.n1Pick } } },
  render: () => (
    <ScreenScenario title={GROWTH_WORDS.n1} pick={GROWTH_WORDS.n1Pick} scenarios={GROWTH_SCENARIOS}>
      {(scenario) => <GrowthMock scenario={scenario} look="two-lines" start="values" />}
    </ScreenScenario>
  ),
};
