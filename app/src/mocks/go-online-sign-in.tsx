import { useEffect, useState } from "react";
import { Banner } from "@/components/banner/banner.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { ONLINE_WORDS } from "./go-online-data.ts";

const SIGN_IN_MS = 1800;

export type SignInState = "idle" | "waiting" | "failed" | "offline";

export function useMockSignIn(outcome: "ok" | "failsOnce" | "offline", onDone: () => void) {
  const [state, setState] = useState<SignInState>("idle");
  const [tries, setTries] = useState(0);

  useEffect(() => {
    if (state !== "waiting") return;
    const timer = setTimeout(() => {
      if (outcome === "failsOnce" && tries === 1) return setState("failed");
      setState("idle");
      onDone();
    }, SIGN_IN_MS);
    return () => clearTimeout(timer);
  }, [state, outcome, tries, onDone]);

  function start() {
    if (outcome === "offline") return setState("offline");
    setTries(tries + 1);
    setState("waiting");
  }

  return { state, start };
}

export function GoOnlineSignIn({ state }: { state: SignInState }) {
  const words = ONLINE_WORDS.signIn;
  if (state === "waiting")
    return (
      <List>
        <ListRow title={words.waiting} busy />
      </List>
    );
  if (state === "failed") return <Banner tone="alert" message={words.failed} />;
  if (state === "offline") return <Banner tone="alert" message={words.offline} />;
  return null;
}
