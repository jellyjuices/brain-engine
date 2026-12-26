import type { Meta, StoryObj } from "@storybook/react-vite";
import { mockHomeServer } from "./brain-tab-states-data.ts";
import { PairingFlow } from "./pairing-flow.tsx";
import { PairingFrame } from "./pairing-frame.tsx";
import { LINK_SCENES, LINK_WORDS } from "./pairing-words.ts";

const meta = {
  title: "Approved/Devices",
  parameters: { layout: "fullscreen" },
  globals: { viewport: { value: "phone", isRotated: false } },
  beforeEach: mockHomeServer,
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const D1OnTheNewDevice: Story = {
  render: () => (
    <PairingFrame
      label={LINK_WORDS.label}
      note={LINK_WORDS.tryIt}
      scenes={LINK_SCENES}
      start="start"
    >
      {(scene) => <PairingFlow scene={scene} />}
    </PairingFrame>
  ),
};
