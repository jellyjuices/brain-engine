import type { ReactNode } from "react";
import { Button } from "@/components/button/button.tsx";
import { copy } from "@/content/index.ts";
import type { LinkedDevice } from "@/lib/sync/devices-api.ts";
import { DeviceHero } from "./device-hero.tsx";
import styles from "./devices.module.css";

export interface NewDeviceProps {
  device?: Pick<LinkedDevice, "type" | "name" | "run">;
  onDone: () => void;
  onAnother: () => void;
  children: ReactNode;
}

function NewDeviceHero({ type, name, run }: NonNullable<NewDeviceProps["device"]>) {
  const words = copy.devices;
  if (run === "linking")
    return (
      <DeviceHero type={type} state="busy" title={words.linkingTitle} line={words.linkingBody} />
    );
  return <DeviceHero type={type} linked title={words.linkedTitle(name)} line={words.linkedBody} />;
}

export function NewDevice({ device, onDone, onAnother, children }: NewDeviceProps) {
  const linked = device && device.run !== "linking";
  return (
    <div className={styles.subpage}>
      {!device && children}
      <div aria-live="polite">{device && <NewDeviceHero {...device} />}</div>
      {linked && (
        <div className={styles.next}>
          <Button block onClick={onDone}>
            {copy.common.done}
          </Button>
          <Button block variant="outlined" onClick={onAnother}>
            {copy.devices.another}
          </Button>
        </div>
      )}
    </div>
  );
}
