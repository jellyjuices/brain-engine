import { useEffect, useState } from "react";
import { MODELS, type Runner, type RunnerScenario } from "./runner-data.ts";

type Search = "looking" | "found" | "none" | "noModels";

const LOOK_MS = 1500;

function searchEnd(scenario: RunnerScenario): Search {
  if (scenario === "none" || scenario === "noModels") return scenario;
  return "found";
}

export function useRunner(scenario: RunnerScenario) {
  const [runner, setRunner] = useState<Runner>(scenario === "tokenError" ? "claude" : "model");
  const [search, setSearch] = useState<Search>("looking");
  const [end, setEnd] = useState(searchEnd(scenario));
  const [model, setModel] = useState(MODELS[0]!);

  useEffect(() => {
    if (search !== "looking" || scenario === "looking") return;
    const timer = window.setTimeout(() => setSearch(end), LOOK_MS);
    return () => window.clearTimeout(timer);
  }, [search, scenario, end]);

  function lookAgain() {
    setEnd("found");
    setSearch("looking");
  }

  return {
    runner,
    setRunner,
    search,
    lookAgain,
    model,
    setModel,
    ready: runner === "claude" || search === "found",
  };
}

export type RunnerState = ReturnType<typeof useRunner>;
