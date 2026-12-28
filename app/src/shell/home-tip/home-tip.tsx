import { useEffect, useState } from "react";
import { isHomeTipDue, noteHomeTipSeen } from "@/lib/platform/home-tip.ts";
import { BrainHomeTip } from "./brain-home-tip.tsx";

export function HomeTip() {
  const [open, setOpen] = useState(isHomeTipDue);

  useEffect(() => {
    if (open) noteHomeTipSeen();
  }, [open]);

  return open ? <BrainHomeTip onClose={() => setOpen(false)} /> : null;
}
