import {
  BRAIN,
  CODES,
  PAIR_SCENES,
  WAITING_ADDS,
  WORKING_CODE,
  type PairScene,
} from "./pairing-data.ts";

export type LinkScene = PairScene | "ended" | "keyboard";

export const LINK_SCENES: { value: LinkScene; label: string }[] = [
  ...PAIR_SCENES,
  { value: "ended", label: "Code ended" },
  { value: "keyboard", label: "Keyboard open" },
];

export const ENDED_CODE = CODES[1]!;
export const WRONG_PASSWORD = "wrong";

const WHERE = "Settings, Your devices, Add a device";

export const LINK_WORDS = {
  label: "D1 · Link this device",
  tryIt: `Mock: the code ${WORKING_CODE} works, ${ENDED_CODE} has ended and any other code is wrong. Any password works, but not "${WRONG_PASSWORD}".`,
  back: "Back",
  keyboard: "The keyboard is here",

  brain: BRAIN.name,
  welcome: "This brain lives on your home server. Link this device to read and add notes here.",
  link: "Link this device",
  fromQr: "Code from the QR",
  checking: "Checking the code",

  codeTitle: "Type the code",
  codeLabel: "Code, 8 letters and numbers",
  whereTitle: "Where the code is",
  whereDevice: "On a linked device",
  whereDevicePath: WHERE,
  whereServer: "On your home server",
  whereServerPath: "The last step of setup",

  wrongTitle: "The code is wrong",
  wrongBody: `Compare it with the code on your other device. If that code is gone, open ${WHERE}, and make a new code.`,
  wrongAction: "Clear the code",
  endedTitle: "The code has ended",
  endedBody: `A code works once, for 10 minutes. On your other device, open ${WHERE}, and make a new code.`,
  endedAction: "Type the new code",
  offlineTitle: "This device is offline",
  offlineBody:
    "The code was not used, so it works until its 10 minutes end. Connect to a network, then send it again.",
  offlineAction: "Send the code again",
  waitTitle: "Too many wrong codes",
  waitBody:
    "You can type a code again when this time ends. Make a new code then, because each code ends after 10 minutes.",

  nameTitle: "Name this device",
  nameHint: "The name shows in Settings, Your devices.",
  name: "Name",
  password: "App password, from setup",
  passwordWrong: "The password is wrong. Type the app password that you set during setup.",
  finish: (name: string) => `Link ${name}`,
  finishing: "Linking",

  doneTitle: (name: string) => `${name} is linked`,
  doneBody: `${BRAIN.name} now opens on this device with your app password.`,
  doneCleared: `The ${WAITING_ADDS} adds that did not send are deleted.`,
  open: `Open ${BRAIN.name}`,
  openTitle: "To-dos opens here",
  openBody: "The device is linked and unlocked.",
  again: "Start again",

  goneTitle: "This device is not linked any more",
  goneBody: "It was deleted in Settings, Your devices.",
  goneSafe: "All your notes are on your home server.",
  goneLost: "The copy on this device is cleared.",
  linkAgain: "Link it again",
  waitingTitle: `${WAITING_ADDS} adds did not send`,
  waitingBody: "This device was deleted in Settings before it sent them.",
  waitingSafe: "All that this device sent before is on your home server.",
  waitingKept: `The ${WAITING_ADDS} adds stay on this device until you link it again.`,
  askTitle: `Delete ${WAITING_ADDS} adds and link this device?`,
  askBody: "The adds are only on this device. You cannot get them back.",
  askNo: "Keep the adds",
  askYes: `Delete ${WAITING_ADDS} adds and link`,

  guideTitle: `Add ${BRAIN.name} to your Home Screen`,
  guideBody: "Link the app on your Home Screen, because it does not share the link with Safari.",
  guide: [
    { title: "Tap Share", sub: "If you cannot see it, tap ••• first." },
    { title: "Tap Add to Home Screen", sub: "Scroll down in the list to find it." },
    { title: `Open ${BRAIN.name}`, sub: "Paste the code there." },
  ],
  copyCode: `Copy code ${WORKING_CODE}`,
  copiedCode: `Copied ${WORKING_CODE}`,
  stayInSafari: "Use Safari instead",
};
