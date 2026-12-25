import { PlusIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { SkeletonList } from "@/components/skeleton-list/skeleton-list.tsx";
import { deviceLook, kindLook } from "@/lib/notes/kinds.ts";
import { deviceStatus, isRunning } from "./device-status.ts";
import type { LinkedDevice } from "./devices-data.ts";
import { DEVICES_WORDS } from "./devices-words.ts";
import { OpenRow } from "./settings-page-nest.tsx";
import type { Devices } from "./use-devices.ts";
import styles from "./devices-mock.module.css";

export const ADD_PAGE = "addDevice";

export function devicePage({ id }: LinkedDevice): string {
  return `device-${id}`;
}

function DeviceRow({ device, unsent }: { device: LinkedDevice; unsent: number }) {
  const { state, line } = deviceStatus(device, unsent);
  const row = { ...deviceLook(device.type), state, title: device.name, sub: line };
  if (isRunning(device)) return <ListRow {...row} />;
  return <OpenRow page={devicePage(device)} {...row} />;
}

export function DevicesList({ sample }: { sample: Devices }) {
  const { load, devices, unsent, loadAgain } = sample;
  if (load === "loading")
    return <SkeletonList shapes={["device", "device", "device"]} label={DEVICES_WORDS.loading} />;
  if (load !== "ready")
    return (
      <div role="alert" className={styles.problem}>
        <List>
          <ListRow
            {...kindLook("device")}
            state="failed"
            title={load === "offline" ? DEVICES_WORDS.offlineTitle : DEVICES_WORDS.errorTitle}
            sub={load === "offline" ? DEVICES_WORDS.offlineBody : DEVICES_WORDS.errorBody}
          />
        </List>
        <Button block onClick={loadAgain}>
          {DEVICES_WORDS.loadAgain}
        </Button>
      </div>
    );
  return (
    <List label={DEVICES_WORDS.title}>
      {devices.map((device) => (
        <DeviceRow key={device.id} device={device} unsent={unsent} />
      ))}
      <OpenRow
        page={ADD_PAGE}
        variant="primary"
        icon={PlusIcon}
        title={DEVICES_WORDS.add}
        sub={DEVICES_WORDS.addHint}
      />
    </List>
  );
}
