import { useState } from "react";
import { Button } from "@/components/button/button.tsx";
import { DeviceHero } from "./device-hero.tsx";
import { DEVICES_WORDS } from "./devices-words.ts";
import { PairingCode } from "./pairing-code.tsx";
import { usePageNav } from "./settings-page-nest.tsx";
import type { Devices } from "./use-devices.ts";
import styles from "./devices-mock.module.css";

export interface DeviceAddPageProps {
  sample: Devices;
  host: string;
  startAt: number;
}

export function DeviceAddPage({ sample, host, startAt }: DeviceAddPageProps) {
  const { back } = usePageNav();
  const [linkId, setLinkId] = useState<string | null>(null);
  const device = sample.devices.find(({ id }) => id === linkId);
  const linked = device !== undefined && device.run !== "linking";

  return (
    <div className={styles.subpage}>
      {!device && (
        <PairingCode host={host} startAt={startAt}>
          <Button variant="ghost" onClick={() => setLinkId(sample.link())}>
            {DEVICES_WORDS.useCode}
          </Button>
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
