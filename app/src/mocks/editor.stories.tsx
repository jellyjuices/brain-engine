import type { Meta, StoryObj } from "@storybook/react-vite";
import { EDITOR_WORDS } from "./editor-data.ts";
import { EditorPageE1 } from "./editor-e1-page.tsx";
import { EditorSheetE2 } from "./editor-e2-sheet.tsx";
import { EditorInlineE3 } from "./editor-e3-inline.tsx";
import { EditorScenario } from "./editor-scenario.tsx";

const meta = {
  title: "Mocks/Editor pages",
  parameters: { layout: "fullscreen" },
  globals: { viewport: { value: "phone", isRotated: false } },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const E1OneEditorPage: Story = {
  render: () => (
    <EditorScenario title={EDITOR_WORDS.e1}>
      {(sample) => <EditorPageE1 sample={sample} />}
    </EditorScenario>
  ),
};

export const E2OneEditSheet: Story = {
  render: () => (
    <EditorScenario title={EDITOR_WORDS.e2}>
      {(sample) => <EditorSheetE2 sample={sample} />}
    </EditorScenario>
  ),
};

export const E3EditInPlace: Story = {
  render: () => (
    <EditorScenario title={EDITOR_WORDS.e3}>
      {(sample) => <EditorInlineE3 sample={sample} />}
    </EditorScenario>
  ),
};
