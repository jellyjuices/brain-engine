import { useState } from "react";
import { Button } from "@/components/button/button.tsx";
import { DeviceHero } from "./device-hero.tsx";
import type { NewDevice } from "./devices-data.ts";
import { DEVICES_WORDS } from "./devices-words.ts";
import { PairingCode } from "./pairing-code.tsx";
import { usePageNav } from "./settings-page-nest.tsx";
import type { Devices } from "./use-devices.ts";
import styles from "./devices-mock.module.css";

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
  const device = sample.devices.find(({ id }) => id === linkId);
  const linked = device !== undefined && device.run !== "linking";

  async function linkWith(code: string) {
    setLinkId(openNewDevice ? sample.add(await openNewDevice(code)) : sample.link());
  }

  return (
    <div className={styles.subpage}>
      {!device && (
        <PairingCode host={host} startAt={startAt}>
          {(code) => (
            <Button variant="ghost" onClick={() => void linkWith(code)}>
              {openNewDevice ? DEVICES_WORDS.scanQr : DEVICES_WORDS.useCode}
            </Button>
          )}
        </PairingCode>
      )}
      <div aria-live="polite">
        {device && (
          <DeviceHero
            type={device.type}
            state={linked ? undefined : "busy"}
            linked={linked}
            title={linked ? DEVICES_WORDS.linkedTitle(device.name) : DEVICES_WORDS.linkingTitle}
            line={linked ? DEVICES_WORDS.linkedBody : DEVICES_WORDS.linkingBody}
          />
        )}
      </div>
      {linked && (
        <div className={styles.next}>
          <Button block onClick={back}>
            {DEVICES_WORDS.see}
          </Button>
          <Button block variant="outlined" onClick={() => setLinkId(null)}>
            {DEVICES_WORDS.another}
          </Button>
        </div>
      )}
    </div>
  );
}
