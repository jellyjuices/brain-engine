import { useEffect } from "react";
import { go } from "@/lib/platform/router.ts";
import type { DevicesState } from "./use-devices.ts";

export function useLeaveHidden(kind: DevicesState["kind"]) {
  useEffect(() => {
    if (kind === "missing") go("/settings", true);
  }, [kind]);
}
