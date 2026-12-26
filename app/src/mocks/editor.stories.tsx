import type { Meta, StoryObj } from "@storybook/react-vite";
import { trackViewport } from "@/lib/platform/viewport.ts";
import { serveRecording } from "./editor-recording.ts";
import { EditorScenario } from "./editor-scenario.tsx";

trackViewport();

const meta = {
  title: "Approved/Editor pages",
  parameters: { layout: "fullscreen" },
  globals: { viewport: { value: "phone", isRotated: false } },
  beforeEach: serveRecording,
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const E1OneEditorPage: Story = {
  render: () => <EditorScenario start="goal" />,
};

export const E2OneEditSheet: Story = {
  render: () => <EditorScenario start="todo" />,
};
