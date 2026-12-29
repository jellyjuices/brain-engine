import { useState } from "react";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import type { SetupStart } from "@/lib/flows/setup/setup-intake-flow.ts";
import { go, HOME } from "@/lib/platform/router.ts";
import type { LinkedAgent } from "@/lib/sync/agent-api.ts";
import { saveSetup, type SetupChoice, type SetupPart } from "@/lib/sync/setup-api.ts";
import { firstPlace, isDone, nextPlace } from "./setup-places.ts";
import { useSetupIntake } from "./use-setup-intake.ts";

async function save(choice: SetupChoice) {
  const res = await saveSetup(choice);
  if (!res.ok) toast(copy.setup.notSaved, { tone: "error" });
}

export function useFirstSetup(first: SetupStart) {
  const [known, setKnown] = useState(first.read);
  const intake = useSetupIntake(first.intake);
  const read = { ...known, answers: Math.max(known.answers, intake.saved.length) };
  const [place, setPlace] = useState(() => (intake.track ? "intake" : firstPlace(read)));

  function leave(part: SetupPart) {
    if (isDone(part, read) || read.skipped.includes(part)) return setPlace(nextPlace(read));
    const now = { ...read, skipped: [...read.skipped, part] };
    setKnown(now);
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
    intake,
    start: () => setPlace(nextPlace(read)),
    open: setPlace,
    leave,
    linkAgent: (agent: LinkedAgent) => setKnown({ ...known, agent }),
    saveAnswers: (answers: number) => setKnown({ ...known, answers }),
    finish,
  };
}
