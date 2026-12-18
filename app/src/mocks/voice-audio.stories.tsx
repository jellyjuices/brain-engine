import type { Meta, StoryObj } from "@storybook/react-vite";
import { MockVoiceApp } from "./voice-audio-app.tsx";

const meta = { title: "Mocks/Voice audio", parameters: { layout: "padded" } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const A1Recording: Story = {
  globals: { viewport: { value: "phone", isRotated: false } },
  parameters: { layout: "fullscreen" },
  render: () => <MockVoiceApp start="record" step="recording" />,
};
export const A2SpokenEntry: Story = {
  render: () => <MockVoiceApp start="entry" />,
};
export const A2TextNotReady: Story = {
  render: () => <MockVoiceApp start="entry" textLater />,
};
