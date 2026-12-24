import type { Meta, StoryObj } from "@storybook/react-vite";
import { ONLINE_SCENES, ONLINE_WORDS } from "./go-online-data.ts";
import { GoOnlineFlow } from "./go-online-flow.tsx";
import { PairingFrame } from "./pairing-frame.tsx";

const meta = {
  title: "Mocks/Use it on your phone",
  parameters: { layout: "fullscreen" },
  globals: { viewport: { value: "desktop", isRotated: false } },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const G1UseItOnYourPhone: Story = {
  render: () => (
    <PairingFrame label={ONLINE_WORDS.label} scenes={ONLINE_SCENES} start="intake">
      {(scene) => <GoOnlineFlow scene={scene} />}
    </PairingFrame>
  ),
};
