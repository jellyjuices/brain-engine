import { useCallback, useEffect, useState } from "react";
import { toStored } from "@/lib/notes/model.ts";
import { back } from "@/lib/platform/router.ts";
import { putNotes } from "@/lib/storage/store.ts";
import { api } from "@/lib/sync/api.ts";
import { failed } from "@/lib/sync/loaded.ts";
import { notePath } from "@/lib/sync/edit-send.ts";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { copy } from "@/content/index.ts";

type Outcome = "loading" | "missing" | "offline" | "error";
type Data = Record<string, unknown>;

function keep(data: Data) {
  void putNotes([toStored(data)]);
}

export function NoteMissing({
  path,
  onFound = keep,
  onBack = () => back(),
}: {
  path: string;
  onFound?: (data: Data) => void;
  onBack?: () => void;
}) {
  const [outcome, setOutcome] = useState<Outcome>(onFound === keep ? "missing" : "loading");
  const load = useCallback(
    async (wanted: () => boolean) => {
      const res = await api<Data>(notePath(path));
      if (!wanted()) return;
      if (res.ok) onFound(res.data);
      else setOutcome(failed(res).kind);
    },
    [path, onFound],
  );
  useEffect(() => {
    let alive = true;
    void load(() => alive);
    return () => {
      alive = false;
    };
  }, [load]);
  function retry() {
    return load(() => true);
  }
  return (
    <>
      <PageHeader title={copy.nav.note} onBack={onBack} />
      {outcome === "loading" && <EmptyState kind="loading" what={copy.states.thisNote} />}
      {outcome === "offline" && <EmptyState kind="offline" onRetry={retry} />}
      {outcome === "error" && (
        <EmptyState kind="error" what={copy.states.thisNote} onRetry={retry} />
      )}
      {outcome === "missing" && (
        <EmptyState title={copy.notes.missingTitle} body={copy.notes.missingBody} />
      )}
    </>
  );
}
