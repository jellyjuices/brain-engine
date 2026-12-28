import type { KindIconState } from "@/components/kind-icon/kind-icon.tsx";
import type { ListRowProps } from "@/components/list/list-row.tsx";
import { copy } from "@/content/index.ts";
import type { LinkedDevice } from "@/lib/sync/devices-api.ts";

export interface DeviceStatus {
  line: string;
  state?: KindIconState;
  variant?: ListRowProps["variant"];
}

export function deviceStatus(device: LinkedDevice, unsent: number): DeviceStatus {
  const words = copy.devices;
  if (device.run === "linking") return { state: "busy", line: words.linking };
  if (device.run === "deleting") return { state: "busy", line: words.deleting };
  if (device.run === "notDeleted")
    return { state: "failed", variant: "danger", line: words.notDeleted };
  if (!device.current) return { line: words.lastSeen(device.seen) };
  if (unsent === 0) return { line: words.thisDevice };
  return {
    state: "busy",
    variant: "warning",
    line: `${words.thisDevice} · ${copy.settings.unsent(unsent)}`,
  };
}
