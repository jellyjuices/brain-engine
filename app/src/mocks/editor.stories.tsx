import type { Meta, StoryObj } from "@storybook/react-vite";
import { serveRecording } from "./editor-recording.ts";
import { EditorScenario } from "./editor-scenario.tsx";

const meta = {
  title: "Mocks/Editor pages",
  parameters: { layout: "fullscreen" },
  globals: { viewport: { value: "phone", isRotated: false } },
  beforeEach: serveRecording,
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const E1OneEditorPage: Story = {
  render: () => <EditorScenario start="person" />,
};

export const E2OneEditSheet: Story = {
  render: () => <EditorScenario start="todo" />,
};

export const E4PropertiesInTwoColumns: Story = {
  render: () => <EditorScenario start="goal" layout="tiles" />,
};
