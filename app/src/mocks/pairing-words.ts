import { BRAIN, CODES, WORKING_CODE } from "./pairing-data.ts";

export type LinkScene = "start" | "qr" | "noCamera" | "expired" | "offline" | "deleted";

export const LINK_SCENES: { value: LinkScene; label: string }[] = [
  { value: "start", label: "First page" },
  { value: "qr", label: "From the camera app" },
  { value: "noCamera", label: "Camera not allowed" },
  { value: "expired", label: "Code expired" },
  { value: "offline", label: "No network" },
  { value: "deleted", label: "Deleted device" },
];

export const EXPIRED_CODE = CODES[1]!;
export const WRONG_PASSWORD = "wrong";

export const LINK_WORDS = {
  label: "D1 · On the new device",
  tryIt: `Mock: the camera finds the QR code after 2 seconds. The code ${WORKING_CODE} works, ${EXPIRED_CODE} is expired and any other code is wrong. Any password works, but not "${WRONG_PASSWORD}".`,

  link: "Link this device",
  where: "The code is on a linked device, in Settings, Devices",
  scan: "Scan QR code",
  enter: "Enter code",
  scanTitle: "Scan the QR code",
  scanHint: "Point the camera at the QR code.",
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
  goneBody: "Link it again to use your brain here.",
};

export const LINK_PROBLEMS = {
  wrong: { title: "The code is wrong", body: "Compare it with the code that shows now." },
  expired: { title: "The code is expired", body: "Use the new code that shows now." },
  offline: { title: "You are offline", body: "Connect this device to the internet." },
};
