import type { Meta, StoryObj } from "@storybook/react-vite";
import { FIGMA, MEET, PLAIN, SLACK } from "./outside-mock-data.ts";
import { SubjectPage, TodoList } from "./outside-mock-parts.tsx";

const meta = {
  title: "Mocks/Outside",
  parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const A1FromLine: Story = {
  name: "A1 From Figma under the line",
  render: () => <TodoList slot="from" links={[FIGMA, MEET]} />,
};
export const A2FromChip: Story = {
  name: "A2 From Figma as the chip",
  render: () => <TodoList slot="tag" links={[FIGMA, MEET]} />,
};
export const B1NotRead: Story = {
  name: "B1 Not read",
  render: () => <TodoList slot="from" links={[FIGMA, SLACK, PLAIN]} />,
};
export const C1ReadAgain: Story = {
  name: "C1 Read again: tap a line",
  render: () => <TodoList slot="from" links={[FIGMA, SLACK]} />,
};
export const D1OutsideLinks: Story = {
  name: "D1 Outside links on a subject page",
  render: () => <SubjectPage />,
};
