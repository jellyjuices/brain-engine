import type { Meta, StoryObj } from "@storybook/react-vite";
import { BRAIN_SAMPLES, BRAIN_WORDS } from "./brain-tab-data.ts";
import { BrainPages } from "./brain-tab-page.tsx";
import { mockHomeServer, setHomeServer, type BrainPhase } from "./brain-tab-states-data.ts";
import { BrainStates } from "./brain-tab-states.tsx";
import { MockFrame } from "./settings-page-frame.tsx";

const NO_SERVER = ["offline", "offlineEmpty", "error"];

const meta = {
  title: "Approved/Brain tab",
  parameters: { layout: "fullscreen" },
  globals: { viewport: { value: "phone", isRotated: false } },
  beforeEach: mockHomeServer,
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

function BrainView({ view }: { view: string }) {
  const sample = BRAIN_SAMPLES[view];
  return sample ? <BrainPages start={sample} /> : <BrainStates start={view as BrainPhase} />;
}

export const B1BrainTab: Story = {
  render: () => (
    <MockFrame
      title={BRAIN_WORDS.b1}
      views={BRAIN_WORDS.views}
      onView={(view) => setHomeServer(!NO_SERVER.includes(view))}
    >
      {(view) => <BrainView view={view} />}
    </MockFrame>
  ),
};
