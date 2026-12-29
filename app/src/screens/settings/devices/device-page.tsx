import { useEffect } from "react";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { copy } from "@/content/index.ts";
import { backUp, go } from "@/lib/platform/router.ts";
import { pagePath, useShownDevice } from "@/screens/settings/page-ids.ts";
import { useSendNow } from "@/screens/settings/use-send-now.ts";
import type { SettingsState } from "@/screens/settings/use-settings.ts";
import { useShellLayout } from "@/shell/use-shell-layout.ts";
import { DeviceView } from "./device-view.tsx";
import { DevicesNotLoaded } from "./devices-not-loaded.tsx";
import { useLeaveHidden } from "./use-leave-hidden.ts";

const LIST = pagePath("devices");

function toList() {
  backUp(LIST);
}

export function DevicePage({ settings }: { settings: SettingsState }) {
  const { kind, list, retry, rename, remove } = settings.devices;
  const id = useShownDevice();
  const device = list?.find((one) => one.id === id && one.run !== "linking");
  const isUnknown = kind !== "missing" && !!list && !device;
  const wide = useShellLayout() === "wide";
  const { send } = useSendNow();
  useLeaveHidden(kind);
  useEffect(() => {
    if (isUnknown) go(LIST, true);
  }, [isUnknown]);

  if (!device)
    return (
      <>
        <PageHeader title={copy.devices.title} glow={!wide} onBack={toList} />
        <DevicesNotLoaded kind={list ? "loading" : kind} onRetry={retry} />
      </>
    );

  return (
    <DeviceView
      device={device}
      unsent={settings.waiting}
      onBack={toList}
      onRename={(name) => rename(device.id, name)}
      onDelete={() => {
        remove(device);
        toList();
      }}
      onSend={() => void send()}
    />
  );
}
