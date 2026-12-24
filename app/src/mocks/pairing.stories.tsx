import type { Meta, StoryObj } from "@storybook/react-vite";
import { PAIR_SCENES, PAIR_WORDS } from "./pairing-data.ts";
import { PairingFlow } from "./pairing-flow.tsx";
import { PairingFrame } from "./pairing-frame.tsx";

const meta = {
  title: "Mocks/Pairing",
  parameters: { layout: "fullscreen" },
  globals: { viewport: { value: "phone", isRotated: false } },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const D1PairThisDevice: Story = {
  render: () => (
    <PairingFrame
      label={PAIR_WORDS.label}
      note={PAIR_WORDS.tryIt}
      scenes={PAIR_SCENES}
      start="fresh"
    >
      {(scene) => <PairingFlow scene={scene} />}
    </PairingFrame>
  ),
};
