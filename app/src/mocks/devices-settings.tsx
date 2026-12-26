import { useState } from "react";
import { Button } from "@/components/button/button.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import type { DevicesScene, NewDevice } from "./devices-data.ts";
import { DEVICES_WORDS } from "./devices-words.ts";
import { BRAIN, workersHost } from "./pairing-data.ts";
import { PairingFlow } from "./pairing-flow.tsx";
import { NestedPages } from "./settings-page-nest.tsx";
import { useDevicePages } from "./use-device-pages.tsx";
import styles from "./devices-mock.module.css";

interface Walk {
  code: string;
  onLinked: (device: NewDevice) => void;
  device?: NewDevice;
}

export function DevicesSettings({ scene }: { scene: DevicesScene }) {
  const [shutOut, setShutOut] = useState<"deleted" | "waiting" | null>(null);
  const [walk, setWalk] = useState<Walk | null>(null);
  const pages = useDevicePages({
    scene,
    host: workersHost(BRAIN.account),
    onDeletedThis: (unsent) => setShutOut(unsent > 0 ? "waiting" : "deleted"),
    openNewDevice: (code) => new Promise((onLinked) => setWalk({ code, onLinked })),
  });

  function leaveWalk() {
    if (walk?.device) walk.onLinked(walk.device);
    setWalk(null);
  }

  if (shutOut) return <PairingFlow scene={shutOut} />;
  return (
    <>
      <div hidden={walk !== null}>
        <NestedPages pages={pages} root="devices" onLeave={() => toast(DEVICES_WORDS.leave)} />
      </div>
      {walk && (
        <>
          <div className={styles.walk}>
            <p>{DEVICES_WORDS.onNewDevice}</p>
            <Button variant="ghost" size="sm" onClick={leaveWalk}>
              {DEVICES_WORDS.stopWalk}
            </Button>
          </div>
          <PairingFlow
            scene="qr"
            code={walk.code}
            phoneName={DEVICES_WORDS.sparePhone}
            onLinked={(device) => setWalk({ ...walk, device })}
          />
        </>
      )}
    </>
  );
}
