import type { Meta, StoryObj } from "@storybook/react-vite";
import { mockHomeServer } from "./brain-tab-states-data.ts";
import { DEVICES_SCENES } from "./devices-data.ts";
import { DevicesSettings } from "./devices-settings.tsx";
import { DEVICES_WORDS } from "./devices-words.ts";
import { PairingFrame } from "./pairing-frame.tsx";

const meta = {
  title: "Approved/Devices",
  parameters: { layout: "fullscreen" },
  globals: { viewport: { value: "phone", isRotated: false } },
  beforeEach: mockHomeServer,
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const F1YourDevices: Story = {
  render: () => (
    <PairingFrame
      label={DEVICES_WORDS.label}
      note={DEVICES_WORDS.tryIt}
      scenes={DEVICES_SCENES}
      start="all"
    >
      {(scene) => <DevicesSettings scene={scene} />}
    </PairingFrame>
  ),
};
