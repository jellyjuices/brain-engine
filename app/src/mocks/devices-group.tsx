import { SectionHeader } from "@/components/section-header/section-header.tsx";
import type { DevicesScene } from "./devices-data.ts";
import { DEVICES_WORDS } from "./devices-words.ts";
import { NestedPages } from "./settings-page-nest.tsx";
import { useDevicePages } from "./use-device-pages.tsx";
import styles from "./devices-mock.module.css";

export function DevicesGroup({ scene, host }: { scene: DevicesScene; host: string }) {
  const pages = useDevicePages({ scene, host });
  const devices = {
    ...pages.devices,
    ownHeader: true,
    body: (
      <>
        <SectionHeader title={DEVICES_WORDS.title} />
        {pages.devices.body}
      </>
    ),
  };
  return (
    <div className={styles.group}>
      <NestedPages pages={{ ...pages, devices }} root="devices" />
    </div>
  );
}
