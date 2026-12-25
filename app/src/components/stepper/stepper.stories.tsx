import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "@/components/button/button.tsx";
import { Stepper, type StepState } from "./stepper.tsx";

const TITLES = ["Build the app", "Send the app", "Save the address", "Open the connection"];

const meta = {
  title: "Components/Stepper",
  component: Stepper,
  args: {
    label: "Put the app online",
    steps: [
      { title: "Build the app", state: "done" },
      { title: "Send the app", state: "busy", detail: "The app is 4 MB." },
      { title: "Save the address", state: "waiting" },
      { title: "Open the connection", state: "waiting" },
    ],
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: "var(--layout-max-width)" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Stepper>;

export default meta;
type Story = StoryObj<typeof meta>;

function StepByStep() {
  const [done, setDone] = useState(0);
  function stateOf(at: number): StepState {
    if (at < done) return "done";
    return at === done ? "busy" : "waiting";
  }
  return (
    <div style={{ display: "grid", gap: "var(--space-xl)", justifyItems: "start" }}>
      <Stepper
        label="Put the app online"
        steps={TITLES.map((title, at) => ({ title, state: stateOf(at) }))}
      />
      <Button onClick={() => setDone((done + 1) % (TITLES.length + 1))}>Finish a step</Button>
    </div>
  );
}

export const Running: Story = {};

export const Grows: Story = { render: () => <StepByStep /> };

export const InARow: Story = {
  args: {
    label: "Setup",
    direction: "row",
    steps: [
      { title: "Your brain", state: "done" },
      { title: "Linked agent", state: "later" },
      { title: "First intake", state: "current" },
      { title: "Devices", state: "waiting" },
    ],
  },
};

export const Failed: Story = {
  args: {
    steps: [
      { title: "Build the app", state: "done" },
      { title: "Send the app", state: "failed", detail: "Cloudflare did not accept the app." },
      { title: "Save the address", state: "waiting" },
    ],
  },
};
