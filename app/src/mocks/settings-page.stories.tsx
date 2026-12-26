import type { Meta, StoryObj } from "@storybook/react-vite";
import { LOCAL } from "@/lib/storage/keys.ts";
import { READY, serveStory } from "@/screens/settings/update-story-server.ts";
import { SETTINGS_WORDS, type SettingsView } from "./settings-page-data.ts";
import { MockFrame } from "./settings-page-frame.tsx";
import { SettingsPages } from "./settings-page-groups.tsx";

function serveView(view: string) {
  if (view === "away") return serveStory({ answer: "offline" })();
  return serveStory(view === "update" ? { status: READY } : {})();
}

function keepDeviceChoices() {
  const kept = [LOCAL.careOff, LOCAL.lockAfter].map(
    (key) => [key, localStorage.getItem(key)] as const,
  );
  const stopServer = serveView("works");
  return () => {
    stopServer();
    kept.forEach(([key, value]) =>
      value === null ? localStorage.removeItem(key) : localStorage.setItem(key, value),
    );
  };
}

const meta = {
  title: "Approved/Settings",
  parameters: { layout: "fullscreen" },
  globals: { viewport: { value: "phone", isRotated: false } },
  beforeEach: keepDeviceChoices,
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const C1Settings: Story = {
  render: () => (
    <MockFrame title={SETTINGS_WORDS.c1} views={SETTINGS_WORDS.views} onView={serveView} wide>
      {(view) => <SettingsPages view={view as SettingsView} />}
    </MockFrame>
  ),
};
