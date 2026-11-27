import type { Meta, StoryObj } from "@storybook/react-vite";
import { MAYA_PATH, MONEY_PATH, seedNotes } from "./one-editor-data.ts";
import { OneEditorFlow } from "./one-editor-flow.tsx";

const meta = {
  title: "Mocks/One editor",
  parameters: { layout: "fullscreen" },
  loaders: [seedNotes],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

function describe(story: string) {
  return { docs: { description: { story } } };
}

export const A1Format: Story = {
  name: "A1 Maya's page: edit and format a note",
  parameters: describe(
    "Select a word and tap Bold or Italic. Put the caret on a line and tap List. The back arrow saves and shows the page. New: Bold, Italic and List, marks show while you type, and the tools come in the Add boxes' order (tap Add, then Journal, to compare).",
  ),
  render: () => <OneEditorFlow path={MAYA_PATH} />,
};

export const A2NameAndTag: Story = {
  name: "A2 Money's page: name someone and add a tag",
  parameters: describe(
    "Tap Mention and pick Maya Chen. Tap Tag and pick a tag; it joins the chips above the tool bar. New: both lists open above the tool bar, as in the Add boxes, with no sheet.",
  ),
  render: () => <OneEditorFlow path={MONEY_PATH} />,
};

export const A3Keys: Story = {
  name: "A3 Maya's page on a wide screen: write with keys",
  globals: { viewport: { value: "desktop", isRotated: false } },
  parameters: describe(
    "Press Cmd+B or Cmd+I on a word. Type @, then Escape to close the list. Cmd+Enter saves and shows the page. New: these keys work on the note page, as in the Add boxes.",
  ),
  render: () => <OneEditorFlow path={MAYA_PATH} wide />,
};
