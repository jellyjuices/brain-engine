import { BRAIN, CODES, WAITING_ADDS, WORKING_CODE } from "./pairing-data.ts";

export type LinkScene =
  "start" | "qr" | "noCamera" | "ended" | "offline" | "tooMany" | "deleted" | "waiting";

export const LINK_SCENES: { value: LinkScene; label: string }[] = [
  { value: "start", label: "First page" },
  { value: "qr", label: "From the camera app" },
  { value: "noCamera", label: "Camera not allowed" },
  { value: "ended", label: "Code ended" },
  { value: "offline", label: "No network" },
  { value: "tooMany", label: "Too many tries" },
  { value: "deleted", label: "Deleted device" },
  { value: "waiting", label: "Adds wait" },
];

export const ENDED_CODE = CODES[1]!;
export const WRONG_PASSWORD = "wrong";

export const LINK_WORDS = {
  label: "D1 · On the new device",
  tryIt: `Mock: tap the camera view to scan. The code ${WORKING_CODE} works, ${ENDED_CODE} has ended and any other code is wrong. Any password works, but not "${WRONG_PASSWORD}".`,

  link: "Link this device",
  where: "The code is on a linked device, in Settings, Devices",
  scan: "Scan QR code",
  enter: "Enter code",
  scanTitle: "Scan the QR code",
  mockScan: "Mock: tap to scan",
  noCamera: "This app is not allowed to use the camera",
  codeTitle: "Enter the code",
  codeLabel: "Code, 8 letters and numbers",
  checking: "Checking the code",

  nameTitle: "Name this device",
  name: "Name",
  password: "App password, from setup",
  passwordWrong: "The password is wrong",
  finish: (name: string) => `Link ${name}`,
  finishing: "Linking",

  brain: BRAIN.name,
  doneTitle: (name: string) => `${name} is linked`,
  open: `Open ${BRAIN.name}`,
  saveTitle: "Save it to your Home Screen",
  saveShare: "Tap Share in the browser bar.",
  saveAdd: "Tap Add to Home Screen.",

  goneTitle: "This device was deleted in Settings",
  waitingTitle: `${WAITING_ADDS} adds did not send`,
  waitingBody: "This device was deleted first. The adds stay here until you link it again.",
  askTitle: `Delete ${WAITING_ADDS} adds?`,
  askBody: "They are only on this device. You cannot undo this.",
  askNo: "Keep the adds",
  askYes: "Delete and link",
};

export const LINK_PROBLEMS = {
  wrong: { title: "The code is wrong", body: "Compare it with the code that shows now." },
  ended: { title: "The code has ended", body: "Use the new code that shows now." },
  offline: { title: "You are offline", body: "Connect this device to the internet." },
  tooMany: { title: "Too many wrong codes", body: "Try again when this time ends." },
};
