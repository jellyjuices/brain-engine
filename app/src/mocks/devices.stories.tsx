import type { Meta, StoryObj } from "@storybook/react-vite";
import { DEVICES_SCENES, DEVICES_WORDS } from "./devices-data.ts";
import { DevicesSettings } from "./devices-settings.tsx";
import { PairingFrame } from "./pairing-frame.tsx";

const meta = {
  title: "Mocks/Devices",
  parameters: { layout: "fullscreen" },
  globals: { viewport: { value: "phone", isRotated: false } },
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
