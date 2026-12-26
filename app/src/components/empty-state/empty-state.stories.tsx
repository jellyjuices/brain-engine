import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { Button } from "@/components/button/button.tsx";
import { ErrorIllustration } from "@/components/illustration/error-illustration.tsx";
import { OfflineIllustration } from "@/components/illustration/offline-illustration.tsx";
import { EmptyState } from "./empty-state.tsx";

const meta = {
  title: "Components/Empty state",
  component: EmptyState,
  args: { title: "Nothing here yet", body: "Add a to-do and it shows up here.", size: "md" },
  argTypes: { size: { control: "inline-radio", options: ["sm", "md"] } },
} satisfies Meta<typeof EmptyState>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Small: Story = { args: { size: "sm", title: "No matches", body: undefined } };
export const TitleOnly: Story = { args: { body: undefined } };
export const Offline: Story = {
  args: {
    illustration: <OfflineIllustration />,
    title: "You are offline",
    body: "Connect this device to the internet to load your notes.",
    action: <Button onClick={fn()}>Check the connection</Button>,
  },
};
export const WithIllustration: Story = {
  args: {
    illustration: <ErrorIllustration />,
    title: "Your notes did not load",
    body: "Your home server did not send them. They are safe there.",
    steps: ["Check that your home server is on.", "Load your notes again."],
    action: <Button onClick={fn()}>Load your notes again</Button>,
  },
};
