import type { Meta, StoryObj } from "@storybook/react-vite";
import { DEVICES_SCENARIOS } from "./devices-data.ts";
import { DevicesInSettings } from "./devices-in-settings.tsx";
import { DevicesOwnPage } from "./devices-own-page.tsx";
import { SetupFrame } from "./setup-frame.tsx";

const meta = {
  title: "Mocks/Settings, your devices",
  parameters: { layout: "fullscreen" },
  globals: { viewport: { value: "phone", isRotated: false } },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const D1 =
  "My pick. The devices sit in Settings, one tap from Add a device. Most owners have two to four. Tap a device to delete it. In this mock, Done acts as if a tablet paired. The QR is a sample and does not scan.";
const D2 =
  "Settings keeps one row, and the devices have their own page. Settings stays short, but each task takes one more tap.";

export const D1InSettings: Story = {
  name: "D1 (A) In Settings",
  parameters: { docs: { description: { story: D1 } } },
  render: () => (
    <SetupFrame title="D1 (A) In Settings" about={D1} scenarios={DEVICES_SCENARIOS}>
      {(scenario) => <DevicesInSettings scenario={scenario} />}
    </SetupFrame>
  ),
};

export const D1InSettingsDesktop: Story = {
  name: "D1 (A) In Settings, desktop",
  parameters: { docs: { description: { story: D1 } } },
  globals: { viewport: { value: "desktop", isRotated: false } },
  render: () => (
    <SetupFrame
      title="D1 (A) In Settings, desktop"
      about={D1}
      scenarios={DEVICES_SCENARIOS}
      wide
      rail
    >
      {(scenario) => <DevicesInSettings scenario={scenario} />}
    </SetupFrame>
  ),
};

export const D2OwnPage: Story = {
  name: "D2 (B) Own page",
  parameters: { docs: { description: { story: D2 } } },
  render: () => (
    <SetupFrame title="D2 (B) Own page" about={D2} scenarios={DEVICES_SCENARIOS}>
      {(scenario) => <DevicesOwnPage scenario={scenario} />}
    </SetupFrame>
  ),
};
