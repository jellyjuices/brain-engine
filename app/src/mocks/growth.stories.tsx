import type { Meta, StoryObj } from "@storybook/react-vite";
import { FIRST_LENSES, LENSES } from "./growth-data.ts";
import { GrowthPages } from "./growth-pages.tsx";
import { GROWTH_WORDS } from "./growth-words.ts";
import { MockFrame } from "./intake-track-frame.tsx";

const meta = {
  title: "Approved/Timeline in Me",
  parameters: { layout: "fullscreen" },
  globals: { viewport: { value: "phone", isRotated: false } },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const PAGES = {
  older: <GrowthPages lenses={LENSES} hasGlance />,
  first: <GrowthPages lenses={FIRST_LENSES} />,
  none: <GrowthPages lenses={[]} />,
};

export const K1Timeline: Story = {
  render: () => (
    <MockFrame
      title={GROWTH_WORDS.title}
      scenarioLabel={GROWTH_WORDS.scenario}
      scenarios={GROWTH_WORDS.scenarios}
    >
      {(scenario) => PAGES[scenario as keyof typeof PAGES]}
    </MockFrame>
  ),
};
