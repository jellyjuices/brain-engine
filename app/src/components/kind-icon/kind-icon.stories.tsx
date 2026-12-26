import type { Meta, StoryObj } from "@storybook/react-vite";
import { KindIcon } from "./kind-icon.tsx";
import { kindLook, type KindName } from "@/lib/notes/kinds.ts";

const KINDS: KindName[] = [
  "todo",
  "journal",
  "person",
  "place",
  "thing",
  "resource",
  "intake",
  "other",
  "area",
  "project",
  "group",
  "topic",
  "event",
  "note",
  "goal",
  "decision",
  "capture",
  "lens",
  "device",
];

const meta = {
  title: "Components/Kind icon",
  component: KindIcon,
  args: { name: "person", icon: kindLook("person").icon, size: "md", variant: "default" },
  argTypes: {
    name: { control: "select", options: KINDS },
    size: { control: "inline-radio", options: ["md", "lg", "xl"] },
    variant: { control: "inline-radio", options: ["default", "primary", "secondary"] },
    state: { control: "inline-radio", options: [undefined, "busy", "failed"] },
  },
} satisfies Meta<typeof KindIcon>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Large: Story = { args: { size: "lg" } };
export const ExtraLarge: Story = { args: { size: "xl" } };
export const Busy: Story = { args: { state: "busy" } };
export const Failed: Story = { args: { state: "failed" } };
export const Primary: Story = { args: { variant: "primary" } };
export const Secondary: Story = { args: { variant: "secondary" } };

export const AllKinds: Story = {
  render: (args) => (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
      {KINDS.map((kind) => (
        <KindIcon key={kind} {...args} name={kind} icon={kindLook(kind).icon} />
      ))}
    </div>
  ),
};
