import { AskButton } from "@/components/ask-button/ask-button.tsx";
import { DeviceAddPage, type OpenNewDevice } from "./device-add-page.tsx";
import { DevicePage } from "./device-page.tsx";
import { codeStart } from "./devices-data.ts";
import { ADD_PAGE, devicePage, SampleDevices } from "./devices-list.tsx";
import { DEVICES_WORDS } from "./devices-words.ts";
import { DEVICE_WORDS } from "./settings-page-data.ts";
import type { NestedPage, PageTree } from "./settings-page-nest.tsx";
import { useDevices, type DevicesOptions } from "./use-devices.ts";

export interface DevicePagesOptions extends DevicesOptions {
  host: string;
  openNewDevice?: OpenNewDevice;
}

export interface DevicePages extends PageTree {
  devices: NestedPage;
}

export function useDevicePages(props: DevicePagesOptions): DevicePages {
  const { host, openNewDevice, ...options } = props;
  const sample = useDevices(options);
  const pages: DevicePages = {
    devices: {
      title: DEVICES_WORDS.title,
      sub: DEVICES_WORDS.hint,
      summary: DEVICE_WORDS.count(sample.devices.length),
      body: <SampleDevices sample={sample} />,
      action: options.scene === "offline" && <AskButton offlineLabel={DEVICES_WORDS.offline} />,
    },
  };
  if (sample.load !== "ready") return pages;
  pages[ADD_PAGE] = {
    parent: "devices",
    title: DEVICES_WORDS.add,
    body: (
      <DeviceAddPage
        sample={sample}
        host={host}
        startAt={codeStart(options.scene)}
        openNewDevice={openNewDevice}
      />
    ),
  };
  sample.devices.forEach((device) => {
    pages[devicePage(device)] = {
      parent: "devices",
      title: device.name,
      ownHeader: true,
      body: <DevicePage device={device} sample={sample} />,
    };
  });
  return pages;
}
