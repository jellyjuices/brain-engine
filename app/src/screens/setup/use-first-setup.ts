import { useState } from "react";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { go, HOME } from "@/lib/platform/router.ts";
import type { LinkedAgent } from "@/lib/sync/agent-api.ts";
import {
  saveSetup,
  type SetupChoice,
  type SetupPart,
  type SetupRead,
} from "@/lib/sync/setup-api.ts";
import { firstPlace, isDone, nextPlace } from "./setup-places.ts";

async function save(choice: SetupChoice) {
  const res = await saveSetup(choice);
  if (!res.ok) toast(copy.setup.notSaved, { tone: "error" });
}

export function useFirstSetup(first: SetupRead) {
  const [read, setRead] = useState(first);
  const [place, setPlace] = useState(() => firstPlace(first));

  function leave(part: SetupPart) {
    if (isDone(part, read) || read.skipped.includes(part)) return setPlace(nextPlace(read));
    const now = { ...read, skipped: [...read.skipped, part] };
    setRead(now);
    setPlace(nextPlace(now));
    void save(now);
  }

  function finish() {
    void save({ ...read, state: "done" });
    go(HOME, true);
  }

  return {
    read,
    place,
    start: () => setPlace(nextPlace(read)),
    open: setPlace,
    leave,
    linkAgent: (agent: LinkedAgent) => setRead({ ...read, agent }),
    finish,
  };
}
