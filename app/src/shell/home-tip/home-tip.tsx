import { useEffect, useState } from "react";
import { isHomeTipDue, noteHomeTipSeen } from "@/lib/platform/home-tip.ts";
import { HomeTipCard } from "./home-tip-card.tsx";

export function HomeTip() {
  const [open, setOpen] = useState(isHomeTipDue);

  useEffect(() => {
    if (open) noteHomeTipSeen();
  }, [open]);

  return open ? <HomeTipCard onClose={() => setOpen(false)} /> : null;
}
