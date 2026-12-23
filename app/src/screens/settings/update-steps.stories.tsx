import type { Meta, StoryObj } from "@storybook/react-vite";
import { UpdateSteps } from "./update-steps.tsx";
import { NEW_VERSION } from "./update-story-server.ts";

const meta = {
  title: "Screens/Settings/Update steps",
  component: UpdateSteps,
  args: { to: NEW_VERSION, step: "restart", slow: false },
} satisfies Meta<typeof UpdateSteps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const RestartTakesLong: Story = { args: { slow: true } };
export const LastStep: Story = { args: { step: "app" } };
