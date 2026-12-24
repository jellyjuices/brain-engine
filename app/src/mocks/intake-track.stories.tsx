import type { Meta, StoryObj } from "@storybook/react-vite";
import { STATUSES, TRACK_WORDS } from "./intake-track-data.ts";
import { MockFrame } from "./intake-track-frame.tsx";
import { IntakeAskedScreen, IntakeTrackScreen } from "./intake-track-screen.tsx";

const meta = {
  title: "Mocks/Intake track",
  parameters: { layout: "fullscreen" },
  globals: { viewport: { value: "phone", isRotated: false } },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const J1TrackAndStages: Story = {
  render: () => (
    <MockFrame
      title={TRACK_WORDS.title}
      scenarioLabel={TRACK_WORDS.scenario}
      scenarios={TRACK_WORDS.scenarios}
    >
      {(scenario) => {
        const status = STATUSES[scenario];
        if (scenario === "asked") return <IntakeAskedScreen />;
        return status && <IntakeTrackScreen status={status} empty={scenario === "empty"} />;
      }}
    </MockFrame>
  ),
};
