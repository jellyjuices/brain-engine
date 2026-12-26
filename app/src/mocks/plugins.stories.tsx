import type { Meta, StoryObj } from "@storybook/react-vite";
import { toast } from "@/components/toast/toast-store.ts";
import { usePluginPages } from "./plugins-pages.tsx";
import { PLUGIN_WORDS } from "./plugins-words.ts";
import { MockFrame } from "./settings-page-frame.tsx";
import { NestedPages } from "./settings-page-nest.tsx";

const meta = {
  title: "Approved/Plugins",
  parameters: { layout: "fullscreen" },
  globals: { viewport: { value: "phone", isRotated: false } },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

function PluginsMock({ view }: { view: string }) {
  return (
    <NestedPages
      pages={usePluginPages(view)}
      root="plugins"
      onLeave={() => toast(PLUGIN_WORDS.leave)}
    />
  );
}

export const A1PluginsInSettings: Story = {
  render: () => (
    <MockFrame title={PLUGIN_WORDS.a1} views={PLUGIN_WORDS.views} wide>
      {(view) => <PluginsMock view={view} />}
    </MockFrame>
  ),
};
