import { useState } from "react";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { useLoaded } from "@/hooks/use-loaded.ts";
import type { Loaded } from "@/lib/sync/loaded.ts";
import { fetchPrivacyView, saveAi, type PrivacyView } from "@/lib/sync/privacy-api.ts";
import { useIntakeLevels } from "./use-intake-levels.ts";

interface Saved {
  over: Loaded<PrivacyView>;
  value: Loaded<PrivacyView>;
}

export function usePrivacy(connection: string) {
  const { loaded, retry } = useLoaded(fetchPrivacyView, connection);
  const [saved, setSaved] = useState<Saved>();
  const intake = useIntakeLevels(connection);
  const shown = saved?.over === loaded ? saved.value : loaded;

  async function setAi(view: PrivacyView, ai: boolean) {
    const res = await saveAi(ai);
    const words = copy.privacy.ai;
    if (!res.ok) return toast(res.offline ? words.notChanged : res.error, { tone: "error" });
    setSaved({ over: loaded, value: { kind: "ready", data: { ...view, ai } } });
    toast(ai ? words.nowOn : words.nowOff);
  }

  return { loaded: shown, retry, setAi, intake };
}
