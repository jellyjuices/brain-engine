import type { Meta, StoryObj } from "@storybook/react-vite";
import { MockFrame } from "./intake-track-frame.tsx";
import { MoveNoteFlow } from "./move-note-flow.tsx";
import { MOVE_WORDS } from "./move-note-words.ts";

const meta = {
  title: "Mocks/Move a note",
  parameters: { layout: "fullscreen" },
  globals: { viewport: { value: "phone", isRotated: false } },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Q1MoveANote: Story = {
  render: () => (
    <MockFrame
      title={MOVE_WORDS.q1}
      scenarioLabel={MOVE_WORDS.scenario}
      scenarios={MOVE_WORDS.scenarios}
      wide
    >
      {(scenario) => <MoveNoteFlow scenario={scenario} />}
    </MockFrame>
  ),
};
