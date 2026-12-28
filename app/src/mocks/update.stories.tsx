import type { Meta, StoryObj } from "@storybook/react-vite";
import { SetupFrame } from "./setup-frame.tsx";
import { UPDATE_SCENARIOS } from "./update-data.ts";
import { UpdateInSettings } from "./update-in-settings.tsx";

const meta = {
  title: "Mocks/Settings, update",
  parameters: { layout: "fullscreen" },
  globals: { viewport: { value: "phone", isRotated: false } },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const U1 =
  "My pick. The notes, Update and each step sit in Settings, under the version. The owner can leave and come back to the same place. A failure stays in view with its reason.";
const U2 =
  "Settings shows one row, and a sheet holds the notes and the steps. Settings stays quiet, but a sheet is easy to close by mistake during an update that takes minutes.";

export const U1InSettings: Story = {
  name: "U1 (A) In Settings",
  parameters: { docs: { description: { story: U1 } } },
  render: () => (
    <SetupFrame title="U1 (A) In Settings" about={U1} scenarios={UPDATE_SCENARIOS}>
      {(scenario) => <UpdateInSettings scenario={scenario} layout="inline" />}
    </SetupFrame>
  ),
};

export const U1InSettingsDesktop: Story = {
  name: "U1 (A) In Settings, desktop",
  parameters: { docs: { description: { story: U1 } } },
  globals: { viewport: { value: "desktop", isRotated: false } },
  render: () => (
    <SetupFrame
      title="U1 (A) In Settings, desktop"
      about={U1}
      scenarios={UPDATE_SCENARIOS}
      wide
      rail
    >
      {(scenario) => <UpdateInSettings scenario={scenario} layout="inline" />}
    </SetupFrame>
  ),
};

export const U2Sheet: Story = {
  name: "U2 (B) A sheet",
  parameters: { docs: { description: { story: U2 } } },
  render: () => (
    <SetupFrame title="U2 (B) A sheet" about={U2} scenarios={UPDATE_SCENARIOS}>
      {(scenario) => <UpdateInSettings scenario={scenario} layout="sheet" />}
    </SetupFrame>
  ),
};
