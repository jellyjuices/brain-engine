import { useState } from "react";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { copy } from "@/content/index.ts";
import { type DevicesScene } from "./devices-data.ts";
import { DevicesGroup } from "./devices-group.tsx";
import { BRAIN, workersHost } from "./pairing-data.ts";
import { PairingFlow } from "./pairing-flow.tsx";

export function DevicesSettings({ scene }: { scene: DevicesScene }) {
  const [shutOut, setShutOut] = useState(false);
  if (shutOut) return <PairingFlow scene="deleted" />;
  return (
    <>
      <PageHeader title={copy.settings.title} />
      <DevicesGroup
        scene={scene}
        host={workersHost(BRAIN.account)}
        onDeletedThis={() => setShutOut(true)}
      />
    </>
  );
}
