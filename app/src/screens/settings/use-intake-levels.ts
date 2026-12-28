import { useState } from "react";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { useLoaded } from "@/hooks/use-loaded.ts";
import type { Loaded } from "@/lib/sync/loaded.ts";
import { fetchIntakeLevels, saveIntakeLevel, type IntakeLevel } from "@/lib/sync/privacy-api.ts";

interface Picked {
  over: Loaded<IntakeLevel[]>;
  parts: IntakeLevel[];
}

export function useIntakeLevels(connection: string) {
  const { loaded, retry } = useLoaded(fetchIntakeLevels, connection);
  const [picked, setPicked] = useState<Picked>();
  const shown: Loaded<IntakeLevel[]> =
    picked?.over === loaded ? { kind: "ready", data: picked.parts } : loaded;

  async function setLevel(parts: IntakeLevel[], next: IntakeLevel) {
    const before = parts.find(({ part }) => part === next.part)!;

    function show(changed: IntakeLevel) {
      setPicked((now) => ({
        over: loaded,
        parts: (now?.over === loaded ? now.parts : parts).map((row) =>
          row.part === changed.part ? changed : row,
        ),
      }));
    }

    show(next);
    const res = await saveIntakeLevel(next);
    const words = copy.privacy.intake;
    if (res.ok)
      return toast(words.saved(words.parts[next.part].title, words.levels[next.level].title));
    show(before);
    toast(res.offline ? words.notSaved : res.error, { tone: "error" });
  }

  return { loaded: shown, retry, setLevel };
}
