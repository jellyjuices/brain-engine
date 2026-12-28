import type { Meta, StoryObj } from "@storybook/react-vite";
import { PLUGIN_SCENARIOS, PLUGIN_WORDS } from "./plugins-data.ts";
import { PluginSettings } from "./plugins-settings.tsx";
import { ScreenScenario } from "./screen-scenario.tsx";

const meta = {
  title: "Mocks/Plugins in Settings",
  parameters: { layout: "fullscreen" },
  globals: { viewport: { value: "phone", isRotated: false } },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const desktop = { viewport: { value: "desktop", isRotated: false } };

export const P1SwitchInRow: Story = {
  name: "P1 (A) Switch in the row",
  parameters: { docs: { description: { story: PLUGIN_WORDS.p1Pick } } },
  render: () => (
    <ScreenScenario title={PLUGIN_WORDS.p1} pick={PLUGIN_WORDS.p1Pick} scenarios={PLUGIN_SCENARIOS}>
      {(scenario) => <PluginSettings scenario={scenario} switchIn="row" />}
    </ScreenScenario>
  ),
};

export const P1Desktop: Story = {
  ...P1SwitchInRow,
  name: "P1 (A) on a large screen",
  globals: desktop,
};

export const P2SwitchInSheet: Story = {
  name: "P2 (B) Switch in the setup sheet",
  parameters: { docs: { description: { story: PLUGIN_WORDS.p2Pick } } },
  render: () => (
    <ScreenScenario title={PLUGIN_WORDS.p2} pick={PLUGIN_WORDS.p2Pick} scenarios={PLUGIN_SCENARIOS}>
      {(scenario) => <PluginSettings scenario={scenario} switchIn="sheet" />}
    </ScreenScenario>
  ),
};

export const P2Desktop: Story = {
  ...P2SwitchInSheet,
  name: "P2 (B) on a large screen",
  globals: desktop,
};
