import { useState } from "react";
import { isDeletedDevice } from "@/lib/lock/device-link.ts";
import { canScan } from "@/lib/platform/qr-camera.ts";

export type LinkWay = "start" | "scan" | "code";

export function useLinkWay(arrived: boolean) {
  const [scans] = useState(canScan);
  const [gone] = useState(isDeletedDevice);
  const starts = scans || gone;
  const [way, setWay] = useState<LinkWay>(arrived || !starts ? "code" : "start");
  return { way, setWay, scans, gone, starts };
}
