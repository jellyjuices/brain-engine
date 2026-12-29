import { DeviceView } from "@/screens/settings/devices/device-view.tsx";
import type { LinkedDevice } from "./devices-data.ts";
import { usePageNav } from "./settings-page-nest.tsx";
import type { Devices } from "./use-devices.ts";

export function DevicePage({ device, sample }: { device: LinkedDevice; sample: Devices }) {
  const { back } = usePageNav();

  function remove() {
    sample.remove(device);
    back();
  }

  return (
    <DeviceView
      device={device}
      unsent={sample.unsent}
      onBack={back}
      onRename={(name) => sample.rename(device.id, name)}
      onDelete={remove}
      onSend={sample.send}
    />
  );
}
