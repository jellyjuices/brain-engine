import type { Meta, StoryObj } from "@storybook/react-vite";
import { Toasts } from "@/components/toast/toasts.tsx";
import { trackViewport } from "@/lib/platform/viewport.ts";
import { IntakeAskedScreen } from "./intake-track-asked.tsx";
import { STARTS } from "./intake-track-data.ts";
import { MockFrame } from "./intake-track-frame.tsx";
import { IntakeTrackScreen } from "./intake-track-screen.tsx";
import { TRACK_WORDS } from "./intake-track-words.ts";

trackViewport();

const meta = {
  title: "Approved/Intake track",
  parameters: { layout: "fullscreen" },
  globals: { viewport: { value: "phone", isRotated: false } },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

function scenarioScreen(scenario: string) {
  if (scenario === "asked") return <IntakeAskedScreen />;
  const start = STARTS[scenario];
  return start && <IntakeTrackScreen start={start} empty={scenario === "empty"} />;
}

export const J1OneQuestionAtATime: Story = {
  render: () => (
    <>
      <MockFrame
        title={TRACK_WORDS.title}
        scenarioLabel={TRACK_WORDS.scenario}
        scenarios={TRACK_WORDS.scenarios}
        flush
      >
        {scenarioScreen}
      </MockFrame>
      <Toasts />
    </>
  ),
};
