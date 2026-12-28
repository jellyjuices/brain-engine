import { useState } from "react";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import {
  failureText,
  linkModel,
  modelIsSilent,
  type FoundModel,
  type LinkedAgent,
} from "@/lib/sync/agent-api.ts";

export function useAgentPick(onLinked: (agent: LinkedAgent) => void) {
  const [checking, setChecking] = useState<FoundModel>();
  const [silent, setSilent] = useState<FoundModel>();

  async function pick(model: FoundModel) {
    if (checking) return;
    setSilent(undefined);
    setChecking(model);
    const res = await linkModel(model);
    setChecking(undefined);
    if (res.ok) {
      onLinked(res.data);
      return toast(copy.setup.agent.nowLinked(res.data.name));
    }
    if (modelIsSilent(res)) return setSilent(model);
    toast(failureText(res), { tone: "error" });
  }

  return { checking, silent, pick: (model: FoundModel) => void pick(model) };
}

export type AgentPick = ReturnType<typeof useAgentPick>;
