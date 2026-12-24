export interface PairedDevice {
  id: string;
  name: string;
  paired: string;
  seen: string;
  current?: boolean;
}

export const THIS_DEVICE: PairedDevice = {
  id: "phone",
  name: "iPhone",
  paired: "Dec 12",
  seen: "today",
  current: true,
};

export const DEVICES: PairedDevice[] = [
  THIS_DEVICE,
  { id: "laptop", name: "Work laptop", paired: "Dec 14", seen: "yesterday" },
  { id: "tablet", name: "Old kitchen tablet", paired: "Oct 3", seen: "Nov 2" },
];

export const NEW_DEVICE: PairedDevice = {
  id: "new",
  name: "Desk computer",
  paired: "today",
  seen: "today",
};

export type DevicesScene = "all" | "one" | "waiting" | "ended" | "offline" | "error";

export const DEVICES_SCENES: { value: DevicesScene; label: string }[] = [
  { value: "all", label: "Three devices" },
  { value: "one", label: "Only this one" },
  { value: "waiting", label: "Adds wait" },
  { value: "ended", label: "Code ended" },
  { value: "offline", label: "No network" },
  { value: "error", label: "Not loaded" },
];

export const DEVICES_WORDS = {
  label: "F1 · Your devices, in Settings",
  tryIt: "Mock: Done in the Add a device sheet acts as if a new device paired.",
  group: "Your devices",
  what: "your devices",
  offline: "Connect to see your devices and add one.",
  add: "Add a device",
  addHint: "Shows a QR and a code",
  seen: (day: string) => `Last seen ${day}`,
  thisDevice: "This device",
  added: (name: string) => `Paired ${name}`,
  facts: (device: PairedDevice) => `Paired ${device.paired}. Last seen ${device.seen}.`,
  otherBody:
    "Delete shuts it out at once. Its copy of your notes clears when it next opens. Adds on it that did not send are lost.",
  thisBody:
    "Delete shuts this device out at once and clears its copy of your notes. To use it again, pair it with a new code.",
  waiting: (n: number) => `${n} adds on this device did not send. Delete loses them.`,
  delete: (name: string) => `Delete ${name}`,
  deleted: (name: string) => `Deleted ${name}`,
};
