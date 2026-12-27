import { useState } from "react";
import { confirmSheet } from "@/components/sheet/confirm-sheet.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { restartServer, serverComesBack } from "@/lib/sync/home-server-api.ts";
import { syncNow } from "@/lib/sync/sync.ts";
import type { UpdateState } from "./use-update.ts";

function askRestart() {
  return confirmSheet(copy.settings.restartAsk, copy.settings.updateAskHint, [
    { id: "restart", label: copy.settings.restart },
    { id: "keep", label: copy.settings.notNow, variant: "outlined" },
  ]);
}

export function useRestart({ ask, markAway }: UpdateState) {
  const [busy, setBusy] = useState(false);

  async function run() {
    const refusal = await restartServer();
    if (refusal) {
      toast(refusal, { tone: "error" });
      return void ask();
    }
    if (!(await serverComesBack())) {
      toast(copy.settings.stillAway, { tone: "error" });
      return markAway();
    }
    toast(copy.settings.restarted);
    void ask();
    void syncNow();
  }

  async function start() {
    if ((await askRestart()) !== "restart") return;
    setBusy(true);
    await run();
    setBusy(false);
  }

  return { busy, start: () => void start() };
}
