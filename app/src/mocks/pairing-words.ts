import { copy } from "@/content/index.ts";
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
  tryIt: `Mock: the camera finds the QR code after 2 seconds. The code ${WORKING_CODE} works, ${EXPIRED_CODE} expired and any other code is wrong. Any password works, but not "${WRONG_PASSWORD}".`,

  link: "Link this device",
  start: {
    title: "Get a code first",
    body: "On a device that is already linked, open Settings, Devices, Add a device.",
  },
  scan: "Scan QR code",
  type: "Type the code",
  scanTitle: "Scan the QR code",
  scanHint: "Point the camera at the QR code on your other device.",
  noCamera: "Camera access is off",
  codeTitle: "Type the code",
  codeLabel: "8-character code",
  checking: "Checking the code…",

  nameTitle: "Name this device",
  name: "Device name",
  password: "App password you chose in setup",
  passwordWrong: copy.lock.wrong,
  finish: (name: string) => `Link ${name}`,
  finishing: "Linking…",

  brain: BRAIN.name,
  doneTitle: (name: string) => `${name} is linked`,
  open: `Open ${BRAIN.name}`,
  saveTitle: `Add ${BRAIN.name} to your Home Screen`,
  saveShare: "Tap Share in your browser.",
  saveAdd: "Tap Add to Home Screen.",

  gone: {
    title: "This device is no longer linked",
    body: "To link it again, open Settings, Devices, Add a device on another device.",
  },
};

export const LINK_PROBLEMS = {
  wrong: { title: "Wrong code", body: "Check the code on your other device, then try again." },
  expired: { title: "This code expired", body: "Use the new code on your other device." },
  offline: { title: "You are offline", body: "Connect to the internet, then try again." },
};
