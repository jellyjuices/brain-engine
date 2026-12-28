import { useLoaded } from "@/hooks/use-loaded.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { fetchAnswers, type Answer } from "@/lib/sync/answers-api.ts";

export function useLensAnswers(path: string, note: StoredNote | undefined): Answer[] | undefined {
  const lens = note?.type === "Lens";
  const { loaded } = useLoaded(
    () => (lens ? fetchAnswers() : Promise.resolve({ kind: "ready" as const, data: [] })),
    `${lens}:${path}`,
  );
  if (!lens || loaded.kind !== "ready") return undefined;
  return loaded.data.find((n) => n.path === path)?.answers;
}
