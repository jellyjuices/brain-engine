import type { Meta, StoryObj } from "@storybook/react-vite";
import { Toasts } from "@/components/toast/toasts.tsx";
import { registerWrites } from "@/lib/sync/writes.ts";
import { GoalsPage } from "./goals-page.tsx";
import { serveGoalsStory } from "./goals-story-server.ts";
import { StoppedGoals } from "./stopped-goals.tsx";

const meta = {
  title: "Screens/Goals",
  component: GoalsPage,
  parameters: { layout: "fullscreen" },
  globals: { viewport: { value: "phone", isRotated: false } },
  beforeEach: () => registerWrites(),
  decorators: [
    (Story) => (
      <main style={{ padding: "var(--space-xl) var(--layout-gutter)", minHeight: "100dvh" }}>
        <Story />
        <Toasts />
      </main>
    ),
  ],
} satisfies Meta<typeof GoalsPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ManyGoals: Story = { beforeEach: serveGoalsStory() };

export const NoGoals: Story = { beforeEach: serveGoalsStory({ goals: [], stopped: [] }) };

export const OnlyStoppedGoals: Story = { beforeEach: serveGoalsStory({ goals: [] }) };

export const Loading: Story = { beforeEach: serveGoalsStory({ answer: "never" }) };

export const DeviceOffline: Story = { beforeEach: serveGoalsStory({ answer: "offline" }) };

export const CouldNotLoad: Story = { beforeEach: serveGoalsStory({ answer: "error" }) };

export const PausedDoneAndArchived: Story = {
  render: () => <StoppedGoals />,
  beforeEach: serveGoalsStory(),
};
