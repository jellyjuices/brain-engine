import type { Meta, StoryObj } from "@storybook/react-vite";
import { MoveNoteLine } from "./move-note-line.tsx";
import { MOVE_LINE_WORDS } from "./move-note-line-words.ts";
import { MockFrame } from "./settings-page-frame.tsx";

const meta = {
  title: "Mocks/Move a note line",
  parameters: { layout: "fullscreen" },
  globals: { viewport: { value: "phone", isRotated: false } },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

function Mock({ title, canAdd }: { title: string; canAdd: boolean }) {
  return (
    <MockFrame title={title} views={MOVE_LINE_WORDS.views} wide>
      {(view) => <MoveNoteLine offline={view === "offline"} canAdd={canAdd} />}
    </MockFrame>
  );
}

export const Q1MoveANoteLine: Story = {
  render: () => <Mock title={MOVE_LINE_WORDS.q1} canAdd={false} />,
};

export const Q2MoveOrAddTheSubject: Story = {
  render: () => <Mock title={MOVE_LINE_WORDS.q2} canAdd />,
};
