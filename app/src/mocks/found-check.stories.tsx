import type { Meta, StoryObj } from "@storybook/react-vite";
import { FoundCheckFlow } from "./found-check-flow.tsx";

const meta = {
  title: "Mocks/Found check",
  parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const A1Unsorted: Story = {
  name: "A1 Unsorted: rows the helper reads",
  render: () => <FoundCheckFlow />,
};

export const B1Journal: Story = {
  name: "B1 Sort a journal entry",
  render: () => <FoundCheckFlow startOpen="sunday" />,
};

export const C1Answer: Story = {
  name: "C1 Sort an intake answer",
  render: () => <FoundCheckFlow startOpen="heavy" />,
};
