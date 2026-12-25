import { useEffect, useState } from "react";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { AskButton } from "@/components/ask-button/ask-button.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { BRAIN_SAMPLES, BRAIN_WORDS } from "./brain-tab-data.ts";
import { BrainHome } from "./brain-tab-home.tsx";
import { ErrorNotice, OfflineEmptyNotice, OfflineNotice } from "./brain-tab-notices.tsx";
import { BrainPages } from "./brain-tab-page.tsx";
import { setHomeServer, STATE_WORDS, type BrainPhase } from "./brain-tab-states-data.ts";

const LOAD_MS = 2400;

export function BrainStates({ start }: { start: BrainPhase }) {
  const [phase, setPhase] = useState<BrainPhase | "ready">(start);
  const [tries, setTries] = useState(0);
  const retrying = tries > 0 && phase === "loading";

  useEffect(() => {
    if (!retrying) return;
    const timer = window.setTimeout(() => {
      const loaded = tries > 1;
      setHomeServer(loaded);
      setPhase(loaded ? "ready" : start);
      if (!loaded && start === "offlineEmpty") {
        toast(STATE_WORDS.offlineEmpty.stillOffline, { tone: "offline" });
      }
    }, LOAD_MS);
    return () => window.clearTimeout(timer);
  }, [retrying, start, tries]);

  function load() {
    setTries(tries + 1);
    setPhase("loading");
  }

  const full = BRAIN_SAMPLES.full!;
  switch (phase) {
    case "ready":
      return <BrainPages start={full} />;
    case "offline":
      return <BrainPages start={full} notice={<OfflineNotice />} />;
    case "loading":
      return (
        <BrainHome sample={null} onOpen={() => toast(BRAIN_WORDS.opens(copy.notes.archive))} />
      );
    default:
      return (
        <>
          <PageHeader title={copy.nav.brain} action={<AskButton />} />
          {phase === "error" ? (
            <ErrorNotice again={tries > 0} onLoad={load} />
          ) : (
            <OfflineEmptyNotice onCheck={load} />
          )}
        </>
      );
  }
}
