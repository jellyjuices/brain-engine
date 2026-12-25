import { useState } from "react";
import { toast } from "@/components/toast/toast-store.ts";
import type { DevicesScene } from "./devices-data.ts";
import { DEVICES_WORDS } from "./devices-words.ts";
import { BRAIN, workersHost } from "./pairing-data.ts";
import { PairingFlow } from "./pairing-flow.tsx";
import { NestedPages } from "./settings-page-nest.tsx";
import { useDevicePages } from "./use-device-pages.tsx";

export function DevicesSettings({ scene }: { scene: DevicesScene }) {
  const [shutOut, setShutOut] = useState(false);
  const pages = useDevicePages({
    scene,
    host: workersHost(BRAIN.account),
    onDeletedThis: () => setShutOut(true),
  });
  if (shutOut) return <PairingFlow scene="deleted" />;
  return <NestedPages pages={pages} root="devices" onLeave={() => toast(DEVICES_WORDS.leave)} />;
}
