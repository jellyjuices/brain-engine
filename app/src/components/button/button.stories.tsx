import type { Meta, StoryObj } from "@storybook/react-vite";
import { PlusIcon } from "@/components/icons/phosphor/index.ts";
import { Button } from "./button.tsx";

const meta = {
  title: "Components/Button",
  component: Button,
  args: {
    children: "Add to-do",
    variant: "primary",
    size: "md",
    disabled: false,
    block: false,
    busy: false,
  },
  argTypes: {
    variant: {
      control: "inline-radio",
      options: ["primary", "secondary", "outlined", "ghost", "danger"],
    },
    size: { control: "inline-radio", options: ["sm", "md", "lg"] },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const WithIcon: Story = { args: { icon: PlusIcon } };

export const Busy: Story = { args: { icon: PlusIcon, busy: true } };

export const BusyWithNoWord: Story = {
  args: { icon: PlusIcon, busy: true, busyLabel: "Adding the to-do" },
};

export const Cloudflare: Story = {
  args: { brand: "cloudflare", children: "Connect to Cloudflare" },
};

export const Block: Story = { args: { block: true } };

export const AllVariants: Story = {
  render: (args) => (
    <div style={{ display: "flex", gap: "var(--space-md)", flexWrap: "wrap" }}>
      <Button {...args} variant="primary">
        Add
      </Button>
      <Button {...args} variant="secondary">
        Sort
      </Button>
      <Button {...args} variant="outlined">
        Find
      </Button>
      <Button {...args} variant="ghost">
        Move
      </Button>
      <Button {...args} variant="danger">
        Delete
      </Button>
      <Button variant="primary" size={args.size} disabled>
        Done
      </Button>
      <Button variant="secondary" size={args.size} disabled>
        Sort
      </Button>
      <Button variant="ghost" size={args.size} disabled>
        Move
      </Button>
    </div>
  ),
};
