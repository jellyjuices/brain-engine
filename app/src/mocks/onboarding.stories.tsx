import type { Meta, StoryObj } from "@storybook/react-vite";
import { trackViewport } from "@/lib/platform/viewport.ts";
import { ONLINE_SCENES, ONLINE_WORDS } from "./go-online-data.ts";
import { DevicesStory } from "./go-online-story.tsx";
import { RUNNER_SCENES, RUNNER_WORDS } from "./intake-runner-data.ts";
import { AgentStory } from "./intake-runner-story.tsx";
import { ONBOARDING_SCENES } from "./onboarding-data.ts";
import { OnboardingFlow } from "./onboarding-flow.tsx";
import { OnboardingFrame } from "./onboarding-frame.tsx";
import { ONBOARDING_WORDS } from "./onboarding-words.ts";

trackViewport();

const meta = {
  title: "Approved/Onboarding",
  parameters: { layout: "fullscreen" },
  globals: { viewport: { value: "desktop", isRotated: false } },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const S1Onboarding: Story = {
  render: () => (
    <OnboardingFrame
      label={ONBOARDING_WORDS.label}
      note={ONLINE_WORDS.tryIt}
      scenes={ONBOARDING_SCENES}
    >
      {(scene, onAgain) => <OnboardingFlow scene={scene} onAgain={onAgain} />}
    </OnboardingFrame>
  ),
};

export const H1WhoProcessesYourBrain: Story = {
  render: () => (
    <OnboardingFrame label={RUNNER_WORDS.label} scenes={RUNNER_SCENES}>
      {(scene) => <AgentStory scene={scene} />}
    </OnboardingFrame>
  ),
};

export const G1LinkADevice: Story = {
  render: () => (
    <OnboardingFrame label={ONLINE_WORDS.label} note={ONLINE_WORDS.tryIt} scenes={ONLINE_SCENES}>
      {(scene) => <DevicesStory scene={scene} />}
    </OnboardingFrame>
  ),
};
