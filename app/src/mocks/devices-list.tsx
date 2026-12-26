import { ArrowClockwiseIcon, PlusIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { ErrorIllustration } from "@/components/illustration/error-illustration.tsx";
import { OfflineIllustration } from "@/components/illustration/offline-illustration.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { SkeletonList } from "@/components/skeleton-list/skeleton-list.tsx";
import { copy } from "@/content/index.ts";
import { deviceLook } from "@/lib/notes/kinds.ts";
import { deviceStatus, isRunning } from "./device-status.ts";
import type { LinkedDevice } from "./devices-data.ts";
import { DEVICES_WORDS } from "./devices-words.ts";
import { OpenRow } from "./settings-page-nest.tsx";
import type { Devices } from "./use-devices.ts";

export const ADD_PAGE = "addDevice";

export function devicePage({ id }: LinkedDevice): string {
  return `device-${id}`;
}

function DeviceRow({ device, unsent }: { device: LinkedDevice; unsent: number }) {
  const { state, variant, line } = deviceStatus(device, unsent);
  const row = { ...deviceLook(device.type), state, variant, title: device.name, sub: line };
  if (isRunning(device)) return <ListRow {...row} />;
  return <OpenRow page={devicePage(device)} {...row} />;
}

function NoDevices({ offline, onRetry }: { offline: boolean; onRetry: () => void }) {
  return (
    <EmptyState
      kind={offline ? "offline" : "error"}
      illustration={offline ? <OfflineIllustration /> : <ErrorIllustration />}
      title={offline ? DEVICES_WORDS.offlineTitle : DEVICES_WORDS.errorTitle}
      body={offline ? DEVICES_WORDS.offlineBody : DEVICES_WORDS.errorBody}
      action={
        <Button icon={ArrowClockwiseIcon} onClick={onRetry}>
          {copy.common.tryAgain}
        </Button>
      }
    />
  );
}

export function DevicesList({ sample }: { sample: Devices }) {
  const { load, devices, unsent, loadAgain } = sample;
  if (load === "loading")
    return <SkeletonList shapes={["device", "device", "device"]} label={DEVICES_WORDS.loading} />;
  if (load !== "ready") return <NoDevices offline={load === "offline"} onRetry={loadAgain} />;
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
