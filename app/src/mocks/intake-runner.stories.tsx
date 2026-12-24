import type { Meta, StoryObj } from "@storybook/react-vite";
import { RUNNER_SCENES, RUNNER_WORDS } from "./intake-runner-data.ts";
import { IntakeRunnerFlow } from "./intake-runner-flow.tsx";
import { PairingFrame } from "./pairing-frame.tsx";

const meta = {
  title: "Mocks/Who runs your intake",
  parameters: { layout: "fullscreen" },
  globals: { viewport: { value: "desktop", isRotated: false } },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const H1WhoRunsYourIntake: Story = {
  render: () => (
    <PairingFrame label={RUNNER_WORDS.label} scenes={RUNNER_SCENES} start="found">
      {(scene) => <IntakeRunnerFlow scene={scene} />}
    </PairingFrame>
  ),
};
