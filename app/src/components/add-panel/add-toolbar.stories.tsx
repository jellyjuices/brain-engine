import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ComponentProps } from "react";
import { AddToolbar } from "./add-toolbar.tsx";

type Shared = Omit<ComponentProps<typeof AddToolbar>, "variant" | "details" | "save">;

function ToolbarStory({ variant, ...rest }: Shared & { variant?: "primary" | "secondary" }) {
  return variant === "secondary" ? (
    <AddToolbar {...rest} variant="secondary" />
  ) : (
    <AddToolbar {...rest} />
  );
}

function none() {}
const rest = { bold: false, italic: false, list: false, tag: false, date: false, mention: false };

const meta = {
  title: "Components/Add toolbar",
  component: ToolbarStory,
  args: {
    list: true,
    actions: { bold: none, italic: none, list: none, tag: none, date: none, link: none },
    pressed: rest,
    drawer: null,
    end: null,
  },
  decorators: [
    (Story) => (
      <div style={{ position: "relative", height: "12rem", transform: "translateZ(0)" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ToolbarStory>;

export default meta;
type Story = StoryObj<typeof meta>;

export const AtRest: Story = {};
export const BoldAndItalicOn: Story = { args: { pressed: { ...rest, bold: true, italic: true } } };
export const ListOn: Story = { args: { pressed: { ...rest, list: true } } };
export const PickerOpen: Story = { args: { pressed: { ...rest, tag: true } } };
export const OnThePage: Story = {
  args: { variant: "secondary", pressed: { ...rest, bold: true } },
};
