import { useEffect, useState } from "react";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { BRAIN_SAMPLES, BRAIN_WORDS } from "./brain-tab-data.ts";
import { BrainHeader, BrainHome } from "./brain-tab-home.tsx";
import { ErrorNotice, OfflineEmptyNotice } from "./brain-tab-notices.tsx";
import { BrainPages } from "./brain-tab-page.tsx";
import { setHomeServer, STATE_WORDS, type BrainPhase } from "./brain-tab-states-data.ts";

const LOAD_MS = 2400;

export function BrainStates({ start }: { start: BrainPhase }) {
  const [phase, setPhase] = useState<BrainPhase | "ready">(start);
  const [tries, setTries] = useState(0);
  const retrying = tries > 0 && phase === "loading";
  const noNetwork = start === "offlineEmpty";

  useEffect(() => {
    if (!retrying) return;
    const timer = window.setTimeout(() => {
      const loaded = tries > 1;
      setHomeServer(loaded);
      setPhase(loaded ? "ready" : start);
      if (!loaded && noNetwork) {
        toast(STATE_WORDS.offlineEmpty.stillOffline, { tone: "offline" });
      }
    }, LOAD_MS);
    return () => window.clearTimeout(timer);
  }, [retrying, noNetwork, start, tries]);

  function load() {
    setTries(tries + 1);
    setPhase("loading");
  }

  const full = BRAIN_SAMPLES.full!;
  switch (phase) {
    case "ready":
      return <BrainPages start={full} />;
    case "offline":
      return <BrainPages start={full} offline />;
    case "loading":
      return (
        <BrainHome
          sample={null}
          offline={noNetwork}
          onOpen={() => toast(BRAIN_WORDS.opens(copy.notes.archive))}
        />
      );
    default:
      return (
        <>
          <BrainHeader offline={noNetwork} />
          {phase === "error" ? (
            <ErrorNotice again={tries > 0} onLoad={load} />
          ) : (
            <OfflineEmptyNotice onCheck={load} />
          )}
        </>
      );
  }
}
