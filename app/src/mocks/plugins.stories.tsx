import type { Meta, StoryObj } from "@storybook/react-vite";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { copy } from "@/content/index.ts";
import { PLUGIN_WORDS } from "./plugins-data.ts";
import { PluginsGroup } from "./plugins-rows.tsx";
import { MockFrame } from "./settings-page-frame.tsx";

const meta = {
  title: "Mocks/Plugins",
  parameters: { layout: "fullscreen" },
  globals: { viewport: { value: "phone", isRotated: false } },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const A1PluginsInSettings: Story = {
  render: () => (
    <MockFrame title={PLUGIN_WORDS.a1} views={PLUGIN_WORDS.views}>
      {(view) => (
        <>
          <PageHeader title={copy.settings.title} />
          <PluginsGroup view={view} />
        </>
      )}
    </MockFrame>
  ),
};
