import { copy } from "@/content/index.ts";
import type { DeviceType } from "@/lib/notes/kinds.ts";

export interface ThisDevice {
  type: DeviceType;
  name: string;
}

export function onHomeServer(): boolean {
  return document.querySelector('meta[name="brain-local"]') !== null;
}

export function thisDevice({ userAgent, maxTouchPoints } = navigator): ThisDevice {
  const names = copy.pairing.deviceNames;
  if (userAgent.includes("iPhone")) return { type: "phone", name: names.iPhone };
  const isIPad = userAgent.includes("Macintosh") && maxTouchPoints > 1;
  if (isIPad || userAgent.includes("iPad")) return { type: "tablet", name: names.iPad };
  if (!userAgent.includes("Android")) return { type: "laptop", name: names.laptop };
  return userAgent.includes("Mobile")
    ? { type: "phone", name: names.phone }
    : { type: "tablet", name: names.tablet };
}
