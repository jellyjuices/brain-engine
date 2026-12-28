import { useState } from "react";
import { Button } from "@/components/button/button.tsx";
import { TextField } from "@/components/field/text-field.tsx";
import type { PairScenario } from "./pair-data.ts";
import { PairHomeScreen } from "./pair-home-screen.tsx";
import { PairPanel } from "./pair-panel.tsx";
import { usePairing } from "./use-pairing.ts";

type Step = "homeScreen" | "code" | "name";

const FIRST_STEPS: Partial<Record<PairScenario, Step>> = { iphone: "homeScreen", qr: "name" };

export function PairTwoSteps({ scenario, guess }: { scenario: PairScenario; guess: string }) {
  const pairing = usePairing(scenario, guess);
  const [step, setStep] = useState<Step>(FIRST_STEPS[scenario] ?? "code");
  if (step === "homeScreen") return <PairHomeScreen onPairHere={() => setStep("name")} />;
  if (step === "code")
    return (
      <PairPanel
        pairing={pairing}
        heading="Type your code"
        hint="Get a code on a paired device: open Settings, then Add a device."
        action="Next"
        onSubmit={() => pairing.checkCode() && setStep("name")}
      >
        <TextField
          label="Code"
          value={pairing.code}
          placeholder="8 letters and digits"
          autoCapitalize="off"
          enterKeyHint="next"
          onChange={pairing.setCode}
        />
      </PairPanel>
    );
  return (
    <PairPanel
      pairing={pairing}
      heading="Name this device"
      hint="The name shows in Settings, in your list of devices."
      action="Pair this device"
      onSubmit={pairing.pair}
    >
      <TextField
        label="Name"
        value={pairing.name}
        autoCapitalize="words"
        onChange={pairing.setName}
      />
      <Button variant="ghost" onClick={() => setStep("code")}>
        Change the code
      </Button>
    </PairPanel>
  );
}
