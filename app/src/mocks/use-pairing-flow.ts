import { useState } from "react";
import type { NewDevice } from "./devices-data.ts";
import { CODE_LOOKS, FIRST_STEP, stepBefore, STEP_LOOKS, type Step } from "./pairing-looks.ts";
import type { PairingPageProps } from "./pairing-page.tsx";
import type { LinkScene } from "./pairing-words.ts";
import { usePairingCode } from "./use-pairing-code.ts";

function onLaptop(): boolean {
  return window.matchMedia("(min-width: 48rem)").matches;
}

export function usePairingFlow(scene: LinkScene, accepted: string, phoneName: string) {
  const first = FIRST_STEP[scene];
  const [laptop] = useState(onLaptop);
  const [step, setStep] = useState<Step>(first);
  const [name, setName] = useState(laptop ? "Laptop" : phoneName);
  const link = usePairingCode(scene, accepted, () => setStep("name"));
  const before = stepBefore(step, first);
  const { size, ...look } = STEP_LOOKS[step];

  function go(next: Step) {
    link.clear();
    setStep(next);
  }

  function onLinked(typed: string) {
    setName(typed);
    go("done");
  }

  const page: Omit<PairingPageProps, "children"> = {
    size,
    drawing: { ...look, ...CODE_LOOKS[link.state], laptop },
    keyboard: scene === "keyboard" && (step === "code" || step === "name"),
    onBack: before ? () => go(before) : undefined,
  };

  const device: NewDevice = { name, type: laptop ? "laptop" : "phone" };
  return { step, device, link, page, go, onLinked, restart: () => go(first) };
}
