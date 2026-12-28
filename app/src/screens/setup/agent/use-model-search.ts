import { useEffect, useState } from "react";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import {
  failureText,
  fetchModels,
  linkModel,
  type FoundModel,
  type LinkedAgent,
} from "@/lib/sync/agent-api.ts";

export type SearchStatus =
  "looking" | "none" | "found" | "checking" | "stopped" | "offline" | "error";

const AI_OFF = "aiOff";

export function isSameModel(one: FoundModel, other?: FoundModel): boolean {
  return one.name === other?.name && one.url === other.url;
}

export function useModelSearch(linked: string | undefined, onLinked: (agent: LinkedAgent) => void) {
  const [status, setStatus] = useState<SearchStatus>("looking");
  const [models, setModels] = useState<FoundModel[]>([]);
  const [picked, setPicked] = useState<FoundModel>();
  const [looks, setLooks] = useState(1);
  const model =
    models.find((found) => isSameModel(found, picked)) ??
    models.find((found) => found.name === linked) ??
    models[0];

  useEffect(() => {
    let alive = true;
    void fetchModels().then((found) => {
      if (!alive) return;
      if (found.kind !== "ready") return setStatus(found.kind === "offline" ? "offline" : "error");
      setModels(found.data);
      setStatus(found.data.length ? "found" : "none");
      if (!found.data.length && looks > 1) toast(copy.setup.agent.noneAgain, { tone: "error" });
    });
    return () => {
      alive = false;
    };
  }, [looks]);

  function look() {
    setStatus("looking");
    setLooks(looks + 1);
  }

  function pick(next: FoundModel) {
    if (status === "checking") return;
    setPicked(next);
    setStatus("found");
  }

  async function check() {
    if (!model) return;
    setStatus("checking");
    const res = await linkModel(model);
    if (res.ok) {
      setStatus("found");
      return onLinked(res.data);
    }
    const reason = res.offline ? undefined : res.data?.reason;
    if (reason && reason !== AI_OFF) return setStatus("stopped");
    setStatus("found");
    toast(failureText(res), { tone: "error" });
  }

  return { status, models, model, look, pick, check: () => void check() };
}

export type ModelSearch = ReturnType<typeof useModelSearch>;
