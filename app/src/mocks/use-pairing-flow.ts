import { useState } from "react";
import type { NewDevice } from "./devices-data.ts";
import type { LinkScene } from "./pairing-words.ts";
import { usePairingCode, type CodeState } from "./use-pairing-code.ts";

type Step = "start" | "scan" | "code" | "name" | "done" | "open";
export type PairingView = Step | "checking" | "error";

const ON_CODE_PAGE: LinkScene[] = ["ended", "offline", "tooMany"];

export interface PairingFlowOptions {
  scene: LinkScene;
  accepted: string;
  phoneName: string;
  onLinked?: (device: NewDevice) => void;
}

function onLaptop(): boolean {
  return window.matchMedia("(min-width: 48rem)").matches;
}

function viewOf(step: Step, state: CodeState): PairingView {
  if (state === "typing") return step;
  if (state === "checking") return step === "code" ? "code" : "checking";
  return "error";
}

export function usePairingFlow({ scene, accepted, phoneName, onLinked }: PairingFlowOptions) {
  const [laptop] = useState(onLaptop);
  const [step, setStep] = useState<Step>(ON_CODE_PAGE.includes(scene) ? "code" : "start");
  const [name, setName] = useState(laptop ? "Laptop" : phoneName);
  const [addsWait, setAddsWait] = useState(scene === "waiting");
  const link = usePairingCode(scene, accepted, () => setStep("name"));

  function go(next: Step) {
    link.clear();
    setAddsWait(addsWait && next === "start");
    setStep(next);
  }

  function retry() {
    if (link.state === "offline") link.send(link.code);
    else link.clear();
  }

  function finish(typed: string) {
    setName(typed);
    setStep("done");
    onLinked?.({ name: typed, type: laptop ? "laptop" : "phone" });
  }

  const view = viewOf(step, link.state);
  return { view, laptop, name, link, addsWait, go, retry, finish };
}

export type PairingFlowState = ReturnType<typeof usePairingFlow>;
