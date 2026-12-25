import type { DeviceType } from "@/lib/notes/kinds.ts";
import { CODE_SECONDS } from "./pairing-data.ts";

export interface LinkedDevice {
  id: string;
  name: string;
  type: DeviceType;
  linked: string;
  seen: string;
  current?: boolean;
  run?: "linking" | "deleting" | "notDeleted";
}

const THIS_DEVICE: LinkedDevice = {
  id: "phone",
  name: "iPhone",
  type: "phone",
  linked: "Dec 12",
  seen: "today",
  current: true,
};

const WORK_LAPTOP: LinkedDevice = {
  id: "laptop",
  name: "Work laptop",
  type: "laptop",
  linked: "Dec 14",
  seen: "yesterday",
};

const KITCHEN_TABLET: LinkedDevice = {
  id: "tablet",
  name: "Old kitchen tablet",
  type: "tablet",
  linked: "Oct 3",
  seen: "Nov 2",
};

export const NEW_DEVICE: Omit<LinkedDevice, "id"> = {
  name: "Desk computer",
  type: "desktop",
  linked: "today",
  seen: "today",
};

export type DevicesScene =
  "all" | "one" | "waiting" | "lastMinute" | "ended" | "notDeleted" | "offline" | "error";

export const DEVICES_SCENES: { value: DevicesScene; label: string }[] = [
  { value: "all", label: "Three devices" },
  { value: "one", label: "Only this one" },
  { value: "waiting", label: "Adds wait" },
  { value: "lastMinute", label: "Code ends soon" },
  { value: "ended", label: "Code ended" },
  { value: "notDeleted", label: "Delete failed" },
  { value: "offline", label: "No network" },
  { value: "error", label: "Not loaded" },
];

const CODE_STARTS: Partial<Record<DevicesScene, number>> = { lastMinute: 68, ended: 0 };

export function codeStart(scene: DevicesScene): number {
  return CODE_STARTS[scene] ?? CODE_SECONDS;
}

export function devicesIn(scene: DevicesScene): LinkedDevice[] {
  if (scene === "one") return [THIS_DEVICE];
  if (scene !== "notDeleted") return [THIS_DEVICE, WORK_LAPTOP, KITCHEN_TABLET];
  return [THIS_DEVICE, { ...WORK_LAPTOP, run: "notDeleted" }, KITCHEN_TABLET];
}
