const THIS_DEVICE = "This device";
const KEEPS_ALL = "Your home server keeps everything.";

function changes(count: number): string {
  return count === 1 ? "1 change" : `${count} changes`;
}

function losesAccess(name: string): string {
  return `${name} will lose access to your brain and your notes.`;
}

export const devices = {
  title: "Devices",
  hint: "Devices that can open your brain.",
  count: (count: number) => (count === 1 ? "1 device" : `${count} devices`),
  none: "No device linked",
  loading: "Loading your devices",
  yours: "your devices",
  errorBody: "Your devices are still linked.",
  listOffline: "Connect to the internet to see your devices.",
  stillOffline: "You are still offline",

  add: "Add a device",
  addHint: "Scan a QR code or type a code",
  newName: "New device",
  linking: "Linking…",
  linkingTitle: "Finish on the new device",
  linkingBody: "Type a name and your app password there.",
  linkedTitle: (name: string) => `${name} is linked`,
  linkedBody: "Type your app password on it to open your brain.",
  another: "Add another device",

  approveTitle: (name: string) => `Approve ${name}?`,
  typeLine: (type: string) => `Device type: ${type}`,
  types: {
    phone: "phone",
    tablet: "tablet",
    laptop: "laptop",
    desktop: "desktop computer",
  },
  matchFirst: (name: string) => `Approve only if ${name} shows these same 4 symbols.`,
  approve: "Approve",
  approving: "Approving…",
  refuse: "Refuse",
  refusing: "Refusing…",
  refused: (name: string) => `Refused ${name}`,
  notApproved: (name: string) => `Could not approve ${name}`,
  notRefused: (name: string) => `Could not refuse ${name}`,
  claimOver: (name: string) => `The time to approve ${name} is over. Scan the new code.`,

  thisDevice: THIS_DEVICE,
  lastSeen: (day: string) => `Last seen ${day}`,
  facts: "About this device",
  linked: "Linked",
  seen: "Last seen",

  rename: (name: string) => `Rename ${name}`,
  nameLabel: "Device name",
  renameYes: "Rename",
  renamed: (name: string) => `Renamed to ${name}`,

  syncingTitle: "Still syncing",
  syncingBody: (count: number) =>
    `${changes(count)} ${count === 1 ? "is" : "are"} only on this device.`,

  delete: (name: string) => `Delete ${name}`,
  deleteAsk: (name: string) => `Delete ${name}?`,
  deleteOther: (name: string) => `${losesAccess(name)} ${KEEPS_ALL}`,
  deleteThis: `${losesAccess(THIS_DEVICE)} ${KEEPS_ALL}`,
  deleteSyncing: (count: number) =>
    `${losesAccess(THIS_DEVICE)} The ${changes(count)} still on it will sync when you link it again.`,
  deleting: "Deleting…",
  deleted: (name: string) => `Deleted ${name}`,
  notDeleted: "Could not delete",
  notDeletedBody: (name: string) => `${name} is still linked and can open your brain.`,

  scan: "Scan this QR code with your new device.",
  typeAt: (host: string) => `Or open ${host} on the new device and type this code.`,
  qr: "QR code to link a device",
  letters: (spelled: string) => `Code: ${spelled}`,
  newLetters: (spelled: string) => `The new code is ${spelled}.`,
  time: "Time until a new code",
  minutesLeft: (minutes: number) => `New code in ${minutes} minutes`,
  secondsLeft: (seconds: number) =>
    `New code in ${seconds} ${seconds === 1 ? "second" : "seconds"}`,
  theCode: "the code",
  offlineBody: "Connect to the internet to get a code.",
};
