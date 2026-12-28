import { DevicesList } from "@/screens/settings/devices/devices-list.tsx";
import { DevicesNotLoaded } from "@/screens/settings/devices/devices-not-loaded.tsx";
import type { LinkedDevice } from "./devices-data.ts";
import { usePageNav } from "./settings-page-nest.tsx";
import type { Devices } from "./use-devices.ts";

export const ADD_PAGE = "addDevice";

export function devicePage({ id }: LinkedDevice): string {
  return `device-${id}`;
}

export function SampleDevices({ sample }: { sample: Devices }) {
  const { open } = usePageNav();
  const { load, devices, unsent, loadAgain } = sample;
  if (load !== "ready") return <DevicesNotLoaded kind={load} onRetry={loadAgain} />;
  return (
    <DevicesList
      devices={devices}
      unsent={unsent}
      addTarget={{ onClick: () => open(ADD_PAGE) }}
      targetOf={(device) => ({ onClick: () => open(devicePage(device)) })}
    />
  );
}
