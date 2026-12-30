import {
  DevicesIcon,
  HardDrivesIcon,
  SlidersHorizontalIcon,
} from "@/components/icons/phosphor/index.ts";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { copy } from "@/content/index.ts";
import { onHomeServer } from "@/lib/platform/this-device.ts";
import { storageTotal } from "@/lib/sync/storage-size.ts";
import { BrainStatus } from "./brain-status.tsx";
import type { DevicesState } from "./devices/use-devices.ts";
import { needsOf } from "./needs.ts";
import { OpenRow } from "./open-row.tsx";
import { PluginsRow } from "./plugins/plugins-row.tsx";
import { PrivacyRow } from "./privacy-row.tsx";
import { lastReachedText, lockText } from "./settings-text.ts";
import type { SettingsState } from "./use-settings.ts";

function serverLine({ away, lastSync, update, storage }: SettingsState): string {
  if (away) return lastReachedText(lastSync);
  const { loaded } = update;
  const facts = [
    loaded.kind === "ready" && copy.settings.version(loaded.data.status.current),
    storage.loaded.kind === "ready" && storageTotal(storage.loaded.data),
  ];
  return facts.filter(Boolean).join(" · ") || copy.settings.serverHint;
}

function devicesLine({ list }: DevicesState): string | undefined {
  if (!list) return undefined;
  return list.length ? copy.devices.count(list.length) : copy.devices.none;
}

export function SettingsRoot({ settings }: { settings: SettingsState }) {
  const { away, update, waiting, faults, lock, devices, agent } = settings;
  const { loaded } = agent;
  const noAgent = onHomeServer() && loaded.kind === "ready" && loaded.data.kind === "none";
  const needs = needsOf({ away, loaded: update.loaded, waiting, faults, noAgent });
  return (
    <>
      <BrainStatus away={away} />
      {needs.length > 0 && (
        <List label={copy.settings.needsYou}>
          {needs.map(({ page, ...need }) =>
            page ? (
              <OpenRow key={need.title} page={page} {...need} />
            ) : (
              <ListRow key={need.title} {...need} />
            ),
          )}
        </List>
      )}
      <List>
        <OpenRow
          page="server"
          icon={HardDrivesIcon}
          title={copy.settings.homeServer}
          sub={serverLine(settings)}
        />
        {devices.kind !== "missing" && (
          <OpenRow
            page="devices"
            icon={DevicesIcon}
            title={copy.devices.title}
            sub={devicesLine(devices)}
          />
        )}
        <OpenRow
          page="app"
          icon={SlidersHorizontalIcon}
          title={copy.settings.appSettings}
          sub={lockText(lock.after)}
        />
      </List>
      <List>
        <PluginsRow settings={settings} />
        <PrivacyRow settings={settings} />
      </List>
    </>
  );
}
