import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { copy } from "@/content/index.ts";
import { Switch } from "./switch.tsx";

const meta = {
  title: "Components/Switch",
  component: Switch,
  args: { on: false, labelledBy: "switch-label", onToggle: () => {} },
} satisfies Meta<typeof Switch>;

export default meta;
type Story = StoryObj<typeof meta>;

function Toggle() {
  const [on, setOn] = useState(false);
  return (
    <>
      <span id="switch-label">{copy.settings.fingerprint}</span>
      <Switch on={on} labelledBy="switch-label" onToggle={() => setOn(!on)} />
    </>
  );
}

export const Off: Story = {};
export const On: Story = { args: { on: true } };
export const Live: Story = { render: () => <Toggle /> };
