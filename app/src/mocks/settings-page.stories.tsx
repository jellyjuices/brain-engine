import type { Meta, StoryObj } from "@storybook/react-vite";
import { List } from "@/components/list/list.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { copy } from "@/content/index.ts";
import { LOCAL } from "@/lib/storage/keys.ts";
import { CareRow } from "@/screens/settings/care-row.tsx";
import { DeviceRow } from "@/screens/settings/device-row.tsx";
import { HomeServer } from "@/screens/settings/home-server.tsx";
import { LockAfterRow } from "@/screens/settings/lock-after-row.tsx";
import { READY, serveStory } from "@/screens/settings/update-story-server.ts";
import { useUpdate } from "@/screens/settings/use-update.ts";
import { PluginsGroup } from "./plugins-rows.tsx";
import { SETTINGS_WORDS } from "./settings-page-data.ts";
import { MockFrame } from "./settings-page-frame.tsx";
import {
  FingerprintSample,
  NotSynced,
  OpensRow,
  ServerStatus,
  SortSteps,
} from "./settings-page-groups.tsx";
import styles from "./settings-page.module.css";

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

function SettingsPage({ view }: { view: string }) {
  const update = useUpdate();
  const away = view === "away";
  return (
    <>
      <PageHeader title={copy.settings.title} />
      {view === "waiting" && <NotSynced />}
      <SectionHeader title={copy.settings.homeServer} />
      <div className={styles.server}>
        <ServerStatus away={away} />
        {!away && <HomeServer update={update} />}
      </div>
      <SectionHeader title={copy.settings.thisDevice} />
      <List>
        <FingerprintSample />
        <LockAfterRow />
        <CareRow />
        <DeviceRow loaded={update.loaded} />
      </List>
      <OpensRow
        group={SETTINGS_WORDS.devices}
        title={SETTINGS_WORDS.devicesRow}
        sub={SETTINGS_WORDS.devicesHint}
      />
      <PluginsGroup view={away ? "offline" : "used"} />
      <SortSteps away={away} />
      <OpensRow
        group={SETTINGS_WORDS.look}
        title={SETTINGS_WORDS.lookRow}
        sub={SETTINGS_WORDS.lookHint}
      />
    </>
  );
}

const meta = {
  title: "Mocks/Settings page",
  parameters: { layout: "fullscreen" },
  globals: { viewport: { value: "phone", isRotated: false } },
  beforeEach: keepDeviceChoices,
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const C1SettingsPage: Story = {
  render: () => (
    <MockFrame title={SETTINGS_WORDS.c1} views={SETTINGS_WORDS.views} onView={serveView}>
      {(view) => <SettingsPage view={view} />}
    </MockFrame>
  ),
};
