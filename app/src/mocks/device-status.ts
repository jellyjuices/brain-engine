import type { KindIconState } from "@/components/kind-icon/kind-icon.tsx";
import type { ListRowProps } from "@/components/list/list-row.tsx";
import type { LinkedDevice } from "./devices-data.ts";
import { DEVICES_WORDS } from "./devices-words.ts";

export interface DeviceStatus {
  line: string;
  state?: KindIconState;
  variant?: ListRowProps["variant"];
}

export function isRunning({ run }: LinkedDevice): boolean {
  return run === "linking" || run === "deleting";
}

export function deviceStatus(device: LinkedDevice, unsent: number): DeviceStatus {
  if (device.run === "linking") return { state: "busy", line: DEVICES_WORDS.linking };
  if (device.run === "deleting") return { state: "busy", line: DEVICES_WORDS.deleting };
  if (device.run === "notDeleted")
    return { state: "failed", variant: "danger", line: DEVICES_WORDS.notDeleted };
  if (!device.current) return { line: DEVICES_WORDS.lastSeen(device.seen) };
  if (unsent === 0) return { line: DEVICES_WORDS.thisDevice };
  return {
    state: "busy",
    variant: "warning",
    line: `${DEVICES_WORDS.thisDevice} · ${DEVICES_WORDS.notSynced(unsent)}`,
  };
}
