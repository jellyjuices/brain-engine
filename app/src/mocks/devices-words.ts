function adds(count: number): string {
  return count === 1 ? "1 add" : `${count} adds`;
}

const STAYS = "All that is on your home server stays there.";

export const DEVICES_WORDS = {
  label: "F1 · Devices, in Settings",
  tryIt: "Mock: in Add a device, the last button opens D1, the page that the new device shows.",
  leave: "Goes back to Settings",
  title: "Devices",
  hint: "Each device that can open your brain.",
  loading: "Loading your devices",

  add: "Add a device",
  addHint: "Link it with a QR or a code",
  useCode: "Mock: use the code on the new device",
  scanQr: "Mock: scan the QR with the new device",
  onNewDevice: "Mock: this is the new device (D1).",
  stopWalk: "Back to F1",
  sparePhone: "Spare phone",
  newName: "New device",
  linking: "Linking",
  linkingTitle: "A new device is linking",
  linkingBody: "On the new device, type its name and the app password.",
  linkedTitle: (name: string) => `${name} is linked`,
  linkedBody: "It can now open your brain with the app password.",
  see: "See your devices",
  another: "Add another device",

  thisDevice: "This device",
  lastSeen: (day: string) => `Last seen ${day}`,
  facts: "About this device",
  linked: "Linked",
  seen: "Last seen",
  notSent: "Adds that did not send",

  rename: (name: string) => `Rename ${name}`,
  nameLabel: "Name of the device",
  renameYes: "Rename",
  renamed: (name: string) => `Renamed to ${name}`,

  wait: (count: number) => `${adds(count)} did not send`,
  waitBody: (count: number) =>
    `${adds(count)} on this device did not send. They stay on this device until they send.`,
  send: "Send now",
  sent: (count: number) => `Sent ${adds(count)} to your home server`,

  delete: (name: string) => `Delete ${name}`,
  deleteAsk: (name: string) => `Delete ${name}?`,
  deleteOther: (name: string) =>
    `${name} cannot open your brain after this. When it next opens, its copy of your notes is cleared. Adds that did not send stay on it until you link it again. ${STAYS}`,
  deleteThis: `This device cannot open your brain until you link it again with a new code. The copy of your notes on it is cleared now. ${STAYS}`,
  deleteAdds: (count: number) =>
    `${adds(count)} did not send. Unsent adds stay on this device until you link it again.`,
  keep: (name: string) => `Keep ${name}`,
  deleting: "Deleting",
  deleted: (name: string) => `Deleted ${name}`,
  notDeleted: "The delete did not work",
  notDeletedBody: (name: string) =>
    `Your home server did not answer, so ${name} is still linked and can open your brain.`,
  deleteAgain: "Delete again",

  errorTitle: "Your devices did not load",
  errorBody: "Your home server did not answer. Your devices stay linked.",
  offline: "Offline",
  offlineTitle: "You are offline",
  offlineBody: "Connect this device to the internet to see your devices. They stay linked.",
  stillOffline: "This device is still offline. Your devices stay linked.",
};
