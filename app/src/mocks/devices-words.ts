import { copy } from "@/content/index.ts";

export const DEVICES_WORDS = {
  ...copy.devices,
  label: "F1 · Devices, in Settings",
  tryIt: "Mock: in Add a device, the last button opens D1, the page that the new device shows.",
  leave: "Goes back to Settings",
  useCode: "Mock: use the code on the new device",
  scanQr: "Mock: scan the QR code with the new device",
  onNewDevice: "Mock: this is the new device (D1).",
  stopWalk: "Back to F1",
  sparePhone: "Spare phone",
  syncing: copy.settings.unsent,
  sent: copy.sync.allSynced,
  offline: copy.states.offlineSign,
};
