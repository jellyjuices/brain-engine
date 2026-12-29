import { useEffect } from "react";
import type { PairSymbol } from "@shared/pairing/symbols.ts";
import { PairSymbols } from "@/components/pair-symbols/pair-symbols.tsx";
import { copy } from "@/content/index.ts";
import { usePoll } from "@/hooks/use-poll.ts";
import { checkApproval } from "@/lib/flows/link/link-flow.ts";
import { thisDevice } from "@/lib/platform/this-device.ts";
import { LinkPage } from "./link-page.tsx";
import { LinkState } from "./link-state.tsx";

const APPROVAL_POLL_MS = 2000;

export function LinkWaitingPage({ symbols }: { symbols: PairSymbol[] }) {
  usePoll(checkApproval, APPROVAL_POLL_MS, true);
  useEffect(() => {
    document.addEventListener("visibilitychange", checkApproval);
    return () => document.removeEventListener("visibilitychange", checkApproval);
  }, []);
  return (
    <LinkPage view="waiting" title={copy.pairing.link}>
      <LinkState
        {...copy.pairing.waiting}
        drawing={{ pose: "near", mood: "hope", laptop: thisDevice().type === "laptop" }}
        action={<PairSymbols symbols={symbols} />}
      />
    </LinkPage>
  );
}
