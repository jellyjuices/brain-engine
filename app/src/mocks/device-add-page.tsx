import { useState } from "react";
import { Button } from "@/components/button/button.tsx";
import { NewDevice as NewDevicePart } from "@/screens/settings/devices/new-device.tsx";
import type { NewDevice } from "./devices-data.ts";
import { DEVICES_WORDS } from "./devices-words.ts";
import { PairingCode } from "./pairing-code.tsx";
import { usePageNav } from "./settings-page-nest.tsx";
import type { Devices } from "./use-devices.ts";

export type OpenNewDevice = (code: string) => Promise<NewDevice>;

export interface DeviceAddPageProps {
  sample: Devices;
  host: string;
  startAt: number;
  openNewDevice?: OpenNewDevice;
}

export function DeviceAddPage({ sample, host, startAt, openNewDevice }: DeviceAddPageProps) {
  const { back } = usePageNav();
  const [linkId, setLinkId] = useState<string | null>(null);

  async function linkWith(code: string) {
    setLinkId(openNewDevice ? sample.add(await openNewDevice(code)) : sample.link());
  }

  return (
    <NewDevicePart
      device={sample.devices.find(({ id }) => id === linkId)}
      onDone={back}
      onAnother={() => setLinkId(null)}
    >
      <PairingCode host={host} startAt={startAt}>
        {(code) => (
          <Button variant="ghost" onClick={() => void linkWith(code)}>
            {openNewDevice ? DEVICES_WORDS.scanQr : DEVICES_WORDS.useCode}
          </Button>
        )}
      </PairingCode>
    </NewDevicePart>
  );
}
