import { PlusIcon } from "@phosphor-icons/react";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import type { DevicesScenario } from "./devices-data.ts";
import type { Devices } from "./use-devices.tsx";

export function DeviceList({ scenario, state }: { scenario: DevicesScenario; state: Devices }) {
  const { devices, failed, add, remove, retry } = state;
  if (scenario === "loading") return <EmptyState kind="loading" what="your devices" size="sm" />;
  if (scenario === "offline")
    return <EmptyState kind="offline" body="Connect to see your devices or add one." size="sm" />;
  if (failed) return <EmptyState kind="error" what="your devices" size="sm" onRetry={retry} />;
  if (devices.length === 0)
    return (
      <EmptyState
        title="No device is paired yet"
        body="Get the first code on your home server. After that, every device needs a code."
        size="sm"
      />
    );
  return (
    <List label="Your devices">
      {devices.map((device) => (
        <ListRow
          key={device.id}
          title={device.name}
          sub={
            device.current
              ? `Paired ${device.added}`
              : `Paired ${device.added}, seen ${device.seen}`
          }
          end={device.current && <span>This device</span>}
          chevron
          onClick={() => void remove(device)}
        />
      ))}
      <ListRow icon={PlusIcon} variant="primary" title="Add a device" onClick={() => void add()} />
    </List>
  );
}
