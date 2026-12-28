import { usePoll } from "@/hooks/use-poll.ts";
import { devicePath, pagePath } from "@/screens/settings/page-ids.ts";
import type { SettingsState } from "@/screens/settings/use-settings.ts";
import { DevicesList } from "./devices-list.tsx";
import { DevicesNotLoaded } from "./devices-not-loaded.tsx";
import { LINK_POLL_MS } from "./use-devices.ts";
import { useLeaveHidden } from "./use-leave-hidden.ts";

export function DevicesPage({ settings }: { settings: SettingsState }) {
  const { kind, list, poll, retry } = settings.devices;
  useLeaveHidden(kind);
  usePoll(poll, LINK_POLL_MS, !!list?.some(({ run }) => run === "linking"));
  if (kind !== "ready" || !list) return <DevicesNotLoaded kind={kind} onRetry={retry} />;
  return (
    <DevicesList
      devices={list}
      unsent={settings.waiting}
      addTarget={{ href: pagePath("devices/add") }}
      targetOf={({ id }) => ({ href: devicePath(id) })}
    />
  );
}
