import type { Meta, StoryObj } from "@storybook/react-vite";
import { LENSES, UNCHANGED_LENSES } from "./growth-data.ts";
import { GrowthPages } from "./growth-pages.tsx";
import { GROWTH_WORDS } from "./growth-words.ts";
import { MockFrame } from "./intake-track-frame.tsx";

const meta = {
  title: "Mocks/Growth",
  parameters: { layout: "fullscreen" },
  globals: { viewport: { value: "phone", isRotated: false } },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const K1ThenAndNow: Story = {
  render: () => (
    <MockFrame
      title={GROWTH_WORDS.title}
      scenarioLabel={GROWTH_WORDS.scenario}
      scenarios={GROWTH_WORDS.scenarios}
    >
      {(scenario) =>
        scenario === "none" ? (
          <GrowthPages lenses={UNCHANGED_LENSES} hasGlance={false} />
        ) : (
          <GrowthPages lenses={LENSES} />
        )
      }
    </MockFrame>
  ),
};
