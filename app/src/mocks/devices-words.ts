import { copy } from "@/content/index.ts";

function changes(count: number): string {
  return count === 1 ? "1 change" : `${count} changes`;
}

function notSynced(count: number): string {
  return `${changes(count)} not synced`;
}

function losesAccess(name: string): string {
  return `${name} will lose access to your brain and your notes.`;
}

const THIS_DEVICE = "This device";
const KEEPS_ALL = "Your home server keeps everything.";

export const DEVICES_WORDS = {
  label: "F1 · Devices, in Settings",
  tryIt: "Mock: in Add a device, the last button opens D1, the page that the new device shows.",
  leave: "Goes back to Settings",
  title: "Devices",
  hint: "Devices that can open your brain.",
  loading: "Loading your devices",

  add: "Add a device",
  addHint: "Scan a QR code or type a code",
  useCode: "Mock: use the code on the new device",
  scanQr: "Mock: scan the QR code with the new device",
  onNewDevice: "Mock: this is the new device (D1).",
  stopWalk: "Back to F1",
  sparePhone: "Spare phone",
  newName: "New device",
  linking: "Linking…",
  linkingTitle: "Finish on the new device",
  linkingBody: "Type a name and your app password there.",
  linkedTitle: (name: string) => `${name} is linked`,
  linkedBody: "You can now open your brain on it.",
  see: copy.common.done,
  another: "Add another device",

  thisDevice: THIS_DEVICE,
  lastSeen: (day: string) => `Last seen ${day}`,
  facts: "About this device",
  linked: "Linked",
  seen: "Last seen",

  rename: (name: string) => `Rename ${name}`,
  nameLabel: "Device name",
  renameYes: "Rename",
  renamed: (name: string) => `Renamed to ${name}`,

  notSynced,
  notSyncedTitle: "Changes not synced",
  notSyncedBody: (count: number) =>
    `${changes(count)} ${count === 1 ? "is" : "are"} only on this device.`,
  send: copy.settings.syncNow,
  sent: copy.sync.none,

  delete: (name: string) => `Delete ${name}`,
  deleteAsk: (name: string) => `Delete ${name}?`,
  deleteOther: (name: string) => `${losesAccess(name)} ${KEEPS_ALL}`,
  deleteThis: `${losesAccess(THIS_DEVICE)} ${KEEPS_ALL}`,
  deleteNotSynced: (count: number) =>
    `${losesAccess(THIS_DEVICE)} The ${changes(count)} still on it will sync when you link it again.`,
  cancel: copy.common.cancel,
  deleting: "Deleting…",
  deleted: (name: string) => `Deleted ${name}`,
  notDeleted: "Could not delete",
  notDeletedBody: (name: string) => `${name} is still linked and can open your brain.`,
  deleteAgain: copy.states.tryAgain,

  errorTitle: "Could not load your devices",
  errorBody: "Your devices are still linked.",
  offline: "Offline",
  offlineTitle: "You are offline",
  offlineBody: "Connect to the internet to see your devices.",
  stillOffline: "You are still offline",
};
