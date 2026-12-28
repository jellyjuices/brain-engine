import { useState } from "react";
import { TextField } from "@/components/field/text-field.tsx";
import type { PairScenario } from "./pair-data.ts";
import { PairHomeScreen } from "./pair-home-screen.tsx";
import { PairPanel } from "./pair-panel.tsx";
import { usePairing } from "./use-pairing.ts";

export function PairOnePage({ scenario, guess }: { scenario: PairScenario; guess: string }) {
  const pairing = usePairing(scenario, guess);
  const [homeScreen, setHomeScreen] = useState(scenario === "iphone");
  if (homeScreen) return <PairHomeScreen onPairHere={() => setHomeScreen(false)} />;
  return (
    <PairPanel
      pairing={pairing}
      heading="Pair this device"
      hint="Get a code on a paired device: open Settings, then Add a device."
      action="Pair this device"
      onSubmit={pairing.pair}
    >
      <TextField
        label="Code"
        value={pairing.code}
        placeholder="8 letters and digits"
        autoCapitalize="off"
        enterKeyHint="next"
        onChange={pairing.setCode}
      />
      <TextField
        label="Name this device"
        value={pairing.name}
        autoCapitalize="words"
        onChange={pairing.setName}
      />
    </PairPanel>
  );
}
