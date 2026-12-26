import { useEffect, useState } from "react";
import { MODELS, type Runner, type RunnerScene } from "./intake-runner-data.ts";

const ANSWER_MS = 1600;

export type SearchStatus = "looking" | "none" | "found" | "checking" | "stopped";

export interface ModelSearch {
  status: SearchStatus;
  model: Runner;
  pick: (model: Runner) => void;
  look: () => void;
  check: () => void;
}

export function useModelSearch(
  scene: RunnerScene,
  onLinked: (model: Runner) => void,
  start: Runner = MODELS[0]!,
): ModelSearch {
  const [status, setStatus] = useState<SearchStatus>("looking");
  const [looks, setLooks] = useState(1);
  const [checks, setChecks] = useState(0);
  const [model, setModel] = useState(start);

  useEffect(() => {
    if (status !== "looking" && status !== "checking") return;
    const timer = setTimeout(() => {
      if (status === "looking")
        return setStatus(scene === "none" && looks === 1 ? "none" : "found");
      if (scene === "stopped" && checks === 1) return setStatus("stopped");
      setStatus("found");
      onLinked(model);
    }, ANSWER_MS);
    return () => clearTimeout(timer);
  }, [status, scene, looks, checks, model, onLinked]);

  return {
    status,
    model,
    pick: (next) => {
      setModel(next);
      setStatus("found");
    },
    look: () => {
      setLooks(looks + 1);
      setStatus("looking");
    },
    check: () => {
      setChecks(checks + 1);
      setStatus("checking");
    },
  };
}
