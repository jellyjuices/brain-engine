import { useState } from "react";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import {
  DEVICES,
  DEVICES_WORDS,
  NEW_DEVICE,
  THIS_DEVICE,
  type DevicesScene,
  type PairedDevice,
} from "./devices-data.ts";
import { addDeviceSheet, deviceSheet } from "./devices-sheets.tsx";

export interface DevicesGroupProps {
  scene: DevicesScene;
  host: string;
  onDeletedThis?: () => void;
}

function DeviceRows({ scene, host, onDeletedThis }: DevicesGroupProps) {
  const [devices, setDevices] = useState(scene === "one" ? [THIS_DEVICE] : DEVICES);

  async function add() {
    if (!(await addDeviceSheet(host, scene === "ended"))) return;
    if (devices.includes(NEW_DEVICE)) return;
    setDevices([...devices, NEW_DEVICE]);
    toast(DEVICES_WORDS.added(NEW_DEVICE.name));
  }

  async function open(device: PairedDevice) {
    if (!(await deviceSheet(device, scene === "waiting"))) return;
    if (device.current && onDeletedThis) return onDeletedThis();
    setDevices((now) => now.filter((other) => other.id !== device.id));
    toast(DEVICES_WORDS.deleted(device.name), { tone: "deleted" });
  }

  return (
    <List label={DEVICES_WORDS.group}>
      {devices.map((device) => (
        <ListRow
          key={device.id}
          title={device.name}
          sub={device.current ? DEVICES_WORDS.thisDevice : DEVICES_WORDS.seen(device.seen)}
          chevron
          onClick={() => void open(device)}
        />
      ))}
      <ListRow
        title={DEVICES_WORDS.add}
        sub={DEVICES_WORDS.addHint}
        chevron
        onClick={() => void add()}
      />
    </List>
  );
}

export function DevicesGroup({ scene, host, onDeletedThis }: DevicesGroupProps) {
  const [failed, setFailed] = useState(scene === "error");
  return (
    <>
      <SectionHeader title={DEVICES_WORDS.group} />
      {failed && (
        <EmptyState
          kind="error"
          size="sm"
          what={DEVICES_WORDS.what}
          onRetry={() => setFailed(false)}
        />
      )}
      {scene === "offline" && (
        <List>
          <ListRow title={copy.states.offlineTitle} sub={DEVICES_WORDS.offline} />
        </List>
      )}
      {!failed && scene !== "offline" && (
        <DeviceRows scene={scene} host={host} onDeletedThis={onDeletedThis} />
      )}
    </>
  );
}
