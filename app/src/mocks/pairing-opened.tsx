import { useState } from "react";
import { BRAIN_SAMPLES } from "./brain-tab-data.ts";
import { BrainPages } from "./brain-tab-page.tsx";
import { PairingSaveTip } from "./pairing-save-tip.tsx";

function onHomeScreen(): boolean {
  return window.matchMedia("(display-mode: standalone)").matches;
}

export function PairingOpened({ laptop }: { laptop: boolean }) {
  const [tip, setTip] = useState(() => !laptop && !onHomeScreen());
  return (
    <>
      <BrainPages start={BRAIN_SAMPLES.full!} />
      {tip && <PairingSaveTip onClose={() => setTip(false)} />}
    </>
  );
}
