import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { ONLINE_WORDS } from "./go-online-data.ts";
import { PluginsGroup } from "./plugins-rows.tsx";
import { AgentPage, AgentTokenPage } from "./settings-page-agent.tsx";
import {
  AGENT_WORDS,
  DEVICE_WORDS,
  PLUGIN_ROOT,
  SERVER_WORDS,
  SETTINGS_WORDS,
  SORT_WORDS,
  STORAGE_WORDS,
  type SettingsView,
} from "./settings-page-data.ts";
import { DevicesPage, LockPage, ThisDevicePage, UnsentPage } from "./settings-page-devices.tsx";
import { LOOK_WORDS } from "./settings-page-look-data.ts";
import { LookDials, LookPage } from "./settings-page-look.tsx";
import { NestedPages, type PageTree } from "./settings-page-nest.tsx";
import { SettingsRoot } from "./settings-page-root.tsx";
import { LinkDevicePage, ServerPage } from "./settings-page-server.tsx";
import { useSettingsSample, type SettingsSample } from "./settings-page-state.ts";
import { StoragePage } from "./settings-page-storage.tsx";

const PLUGIN_VIEW: Partial<Record<SettingsView, string>> = {
  away: "offline",
  plugin: "fix",
  fresh: "fresh",
};

function SortingPage({ steps }: Pick<SettingsSample, "steps">) {
  return (
    <List label={SORT_WORDS.title}>
      {steps.map(({ title, sub, state }) => (
        <ListRow key={title} title={title} sub={sub} end={SETTINGS_WORDS.states[state]} />
      ))}
    </List>
  );
}

function groupPages(sample: SettingsSample): PageTree {
  return {
    settings: { title: copy.settings.title, body: <SettingsRoot sample={sample} /> },
    homeServer: {
      title: copy.settings.homeServer,
      sub: SERVER_WORDS.hint,
      body: <ServerPage sample={sample} />,
    },
    devices: {
      title: DEVICE_WORDS.devices,
      sub: DEVICE_WORDS.devicesHint,
      body: <DevicesPage sample={sample} />,
    },
    thisDevice: {
      title: copy.settings.thisDevice,
      sub: DEVICE_WORDS.thisHint,
      body: <ThisDevicePage sample={sample} />,
    },
    plugins: {
      title: PLUGIN_ROOT.title,
      sub: PLUGIN_ROOT.hint,
      body: <PluginsGroup view={PLUGIN_VIEW[sample.view] ?? "used"} />,
    },
    sorting: {
      title: SORT_WORDS.title,
      sub: SORT_WORDS.hint,
      body: <SortingPage steps={sample.steps} />,
    },
    look: { title: LOOK_WORDS.title, sub: LOOK_WORDS.hint, body: <LookPage sample={sample} /> },
  };
}

function deepPages(sample: SettingsSample): PageTree {
  return {
    linkDevice: {
      parent: "homeServer",
      title: ONLINE_WORDS.title,
      ownHeader: true,
      body: <LinkDevicePage sample={sample} />,
    },
    storage: {
      parent: "homeServer",
      title: STORAGE_WORDS.title,
      sub: STORAGE_WORDS.hint,
      body: <StoragePage fresh={sample.fresh} />,
    },
    agent: {
      parent: "homeServer",
      title: AGENT_WORDS.title,
      sub: AGENT_WORDS.hint,
      body: <AgentPage sample={sample} />,
    },
    agentToken: {
      parent: "agent",
      title: AGENT_WORDS.details,
      sub: AGENT_WORDS.detailsHint,
      body: <AgentTokenPage />,
    },
    lock: {
      parent: "thisDevice",
      title: DEVICE_WORDS.lock,
      sub: DEVICE_WORDS.lockHint,
      body: <LockPage sample={sample} />,
    },
    unsent: {
      parent: "thisDevice",
      title: copy.settings.unsent,
      sub: sample.away ? DEVICE_WORDS.unsentAwayHint : copy.settings.unsentHint,
      body: <UnsentPage sample={sample} />,
    },
    lookColours: {
      parent: "look",
      title: LOOK_WORDS.colours,
      sub: LOOK_WORDS.coloursHint,
      body: <LookDials dials={["colour", "grey", "mode"]} sample={sample} />,
    },
    lookShapes: {
      parent: "look",
      title: LOOK_WORDS.shapes,
      sub: LOOK_WORDS.shapesHint,
      body: <LookDials dials={["mark", "set", "softness", "corners"]} sample={sample} />,
    },
  };
}

export function SettingsPages({ view }: { view: SettingsView }) {
  const sample = useSettingsSample(view);
  return (
    <NestedPages
      pages={{ ...groupPages(sample), ...deepPages(sample) }}
      root="settings"
      besideRoot="homeServer"
      onLeave={() => toast(SETTINGS_WORDS.leave)}
    />
  );
}
