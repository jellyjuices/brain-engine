import { useState } from "react";
import { toast } from "@/components/toast/toast-store.ts";
import { Toasts } from "@/components/toast/toasts.tsx";
import { copy } from "@/content/index.ts";
import { foundCopy } from "./found-check-copy.ts";
import { EMPTY_DRAFT, ROWS, type Draft } from "./found-check-data.ts";
import { FoundCheckScreen } from "./found-check-screen.tsx";
import { MockScreen } from "./mock-screen.tsx";
import { UnsortedMock } from "./unsorted-mock.tsx";
import { useFakeReader } from "./use-fake-reader.ts";

export function FoundCheckFlow({ startOpen = null }: { startOpen?: string | null }) {
  const reader = useFakeReader(ROWS);
  const [openId, setOpenId] = useState(startOpen);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const open = reader.rows.find((r) => r.id === openId);
  const source = open && open.kind !== "capture" && open.state === "ready" ? open : undefined;

  return (
    <>
      <MockScreen label={copy.nav.inbox}>
        {source ? (
          <FoundCheckScreen
            key={source.id}
            source={source}
            draft={drafts[source.id] ?? EMPTY_DRAFT}
            onDraft={(draft) => setDrafts((d) => ({ ...d, [source.id]: draft }))}
            onBack={() => setOpenId(null)}
            onConfirm={(kept) => {
              reader.remove(source.id);
              setOpenId(null);
              if (kept.length === 0) {
                toast(foundCopy.nothingAdded);
                return;
              }
              toast(foundCopy.addedTo(kept), {
                action: { label: copy.common.undo, onClick: () => reader.restore(source.id) },
              });
            }}
          />
        ) : (
          <UnsortedMock rows={reader.rows} onOpen={setOpenId} onRetry={reader.retry} />
        )}
      </MockScreen>
      <Toasts />
    </>
  );
}
