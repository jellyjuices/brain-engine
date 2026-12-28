import { LOCAL } from "@/lib/storage/keys.ts";
import { thisDevice } from "./this-device.ts";

const DUE = "due";

export function offerHomeTip() {
  if (localStorage.getItem(LOCAL.homeTip)) return;
  if (thisDevice().type === "laptop" || matchMedia("(display-mode: standalone)").matches) return;
  localStorage.setItem(LOCAL.homeTip, DUE);
}

export function isHomeTipDue(): boolean {
  return localStorage.getItem(LOCAL.homeTip) === DUE;
}

export function noteHomeTipSeen() {
  localStorage.setItem(LOCAL.homeTip, "seen");
}
