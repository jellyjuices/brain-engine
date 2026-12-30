import { PlusIcon } from "@/components/icons/phosphor/index.ts";
import { List } from "@/components/list/list.tsx";
import { ListRow, type ListRowProps } from "@/components/list/list-row.tsx";
import { copy } from "@/content/index.ts";
import { deviceLook } from "@/lib/notes/kinds.ts";
import type { LinkedDevice } from "@/lib/sync/devices-api.ts";
import { deviceStatus } from "./device-status.ts";

type RowTarget = Pick<ListRowProps, "href" | "onClick">;

export interface DevicesListProps {
  devices: LinkedDevice[];
  unsent: number;
  addTarget: RowTarget;
  targetOf: (device: LinkedDevice) => RowTarget;
}

function isRunning({ run }: LinkedDevice): boolean {
  return run === "linking" || run === "deleting";
}

export function DevicesList({ devices, unsent, addTarget, targetOf }: DevicesListProps) {
  return (
    <List label={copy.devices.title}>
      {devices.map((device) => {
        const { line, ...status } = deviceStatus(device, unsent);
        const opens = !isRunning(device);
        return (
          <ListRow
            key={device.id}
            {...deviceLook(device.type)}
            {...status}
            title={device.name}
            sub={line}
            chevron={opens}
            {...(opens && targetOf(device))}
          />
        );
      })}
      <ListRow
        variant="primary"
        icon={PlusIcon}
        title={copy.devices.add}
        sub={copy.devices.addHint}
        chevron
        {...addTarget}
      />
    </List>
  );
}
