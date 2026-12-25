import type { Meta, StoryObj } from "@storybook/react-vite";
import { ProgressBar } from "./progress-bar.tsx";

const meta = {
  title: "Components/Progress bar",
  component: ProgressBar,
  args: { label: "Step 3 of 5", done: 3, total: 5 },
  argTypes: { done: { control: { type: "range", min: 0, max: 5, step: 1 } } },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: "var(--layout-max-width)" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ProgressBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Step: Story = {};
export const Empty: Story = { args: { label: "Step 0 of 5", done: 0 } };
export const Full: Story = { args: { label: "Step 5 of 5", done: 5 } };
export const LastMinute: Story = {
  args: {
    label: "Time left",
    valueText: "40 seconds left",
    done: 40,
    total: 600,
    tone: "alert",
    countdown: true,
  },
};
