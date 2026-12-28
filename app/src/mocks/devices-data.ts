import type { CodeState } from "./pair-code.tsx";
import type { Scenario } from "./setup-frame.tsx";

export const APP_ADDRESS = "brain.maple-street.workers.dev";

export interface Device {
  id: string;
  name: string;
  added: string;
  seen: string;
  current?: boolean;
}

export type DevicesScenario =
  | "list"
  | "only"
  | "long"
  | "loading"
  | "empty"
  | "error"
  | "offline"
  | "codeLoading"
  | "codeError"
  | "codeEnded";

export const DEVICES_SCENARIOS: Scenario<DevicesScenario>[] = [
  { value: "list", label: "Four devices" },
  { value: "only", label: "Only this device" },
  { value: "long", label: "Long names" },
  { value: "loading", label: "Loading" },
  { value: "empty", label: "No device paired yet" },
  { value: "error", label: "Devices did not load" },
  { value: "offline", label: "Offline" },
  { value: "codeLoading", label: "Add a device: code loading" },
  { value: "codeError", label: "Add a device: code did not load" },
  { value: "codeEnded", label: "Add a device: code ended" },
];

const THIS_DEVICE: Device = {
  id: "this",
  name: "My phone",
  added: "3 November",
  seen: "now",
  current: true,
};

const FOUR: Device[] = [
  THIS_DEVICE,
  { id: "laptop", name: "Work laptop", added: "3 November", seen: "2 hours ago" },
  { id: "tablet", name: "Kitchen tablet", added: "18 November", seen: "yesterday" },
  { id: "old", name: "Old phone", added: "3 November", seen: "41 days ago" },
];

const LONG: Device[] = [
  { ...THIS_DEVICE, name: "The phone I carry to work and back again" },
  {
    id: "long",
    name: "Studio computer beside the window on the second floor",
    added: "18 November",
    seen: "12 days ago",
  },
];

export const NEW_DEVICE: Device = {
  id: "new",
  name: "My tablet",
  added: "today",
  seen: "now",
};

export function startDevices(scenario: DevicesScenario): Device[] {
  if (scenario === "empty") return [];
  if (scenario === "only") return [THIS_DEVICE];
  return scenario === "long" ? LONG : FOUR;
}

const CODE_STATES: Partial<Record<DevicesScenario, CodeState>> = {
  codeLoading: "loading",
  codeError: "error",
  codeEnded: "ended",
};

export function codeState(scenario: DevicesScenario): CodeState {
  return CODE_STATES[scenario] ?? "ready";
}
