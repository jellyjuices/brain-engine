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
  ...copy.pairing,
  label: "D1 · On the new device",
  tryIt: `Mock: the camera finds the QR code after 2 seconds. The code ${WORKING_CODE} works, ${EXPIRED_CODE} expired and any other code is wrong. Any password works, but not "${WRONG_PASSWORD}".`,

  start: { title: "Get a code first", body: copy.pairing.getCode },
  scan: "Scan QR code",
  type: "Type the code",
  scanTitle: "Scan the QR code",
  scanHint: "Point the camera at the QR code on your other device.",
  noCamera: "Camera access is off",

  brain: BRAIN.name,
  saveTitle: `Add ${BRAIN.name} to your Home Screen`,
  saveShare: "Tap Share in your browser.",
  saveAdd: "Tap Add to Home Screen.",

  gone: {
    title: "This device is no longer linked",
    body: "To link it again, open Settings, Devices, Add a device on another device.",
  },
};
