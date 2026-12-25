import type { Meta, StoryObj } from "@storybook/react-vite";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { kindLook } from "@/lib/notes/kinds.ts";
import { SkeletonList } from "./skeleton-list.tsx";

const meta = {
  title: "Components/Skeleton list",
  component: SkeletonList,
  args: { shapes: ["area", "project", "person", "event"], label: "Loading your notes" },
} satisfies Meta<typeof SkeletonList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const BesideRealRows: Story = {
  render: (args) => (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
      <SkeletonList {...args} />
      <List>
        <ListRow {...kindLook("area")} title="Areas" sub="3 notes" />
        <ListRow {...kindLook("project")} title="Projects" sub="2 notes" />
        <ListRow {...kindLook("person")} title="People" sub="3 notes" />
        <ListRow {...kindLook("event")} title="Events" sub="2 notes" />
      </List>
    </div>
  ),
};
