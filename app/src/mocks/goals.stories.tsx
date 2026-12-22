import type { Meta, StoryObj } from "@storybook/react-vite";
import { GoalsMock } from "./goals-mock.tsx";
import type { Start } from "./goals-types.ts";

const STARTS: Start[] = ["goals", "goal", "history", "new"];

const meta = {
  title: "Mocks/Goals",
  parameters: { layout: "fullscreen" },
  globals: { viewport: { value: "phone", isRotated: false } },
  args: { start: "goals" },
  argTypes: { start: { control: "inline-radio", options: STARTS } },
} satisfies Meta<{ start: Start }>;
export default meta;
type Story = StoryObj<{ start: Start }>;

export const G1ActionLeads: Story = {
  render: ({ start }) => <GoalsMock key={start} approach="G1" start={start} />,
};

export const G2WhyLeads: Story = {
  render: ({ start }) => <GoalsMock key={start} approach="G2" start={start} />,
};
