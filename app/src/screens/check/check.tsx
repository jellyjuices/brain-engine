import { useState } from "react";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { useGroups } from "@/hooks/use-groups.ts";
import { useNotes } from "@/hooks/use-notes.ts";
import { useRoute } from "@/hooks/use-route.ts";
import { back } from "@/lib/platform/router.ts";
import { copy } from "@/content/index.ts";
import { CheckForm } from "./check-form.tsx";

export function CheckScreen() {
  const id = useRoute().rest;
  const notes = useNotes();
  const { data } = useGroups();
  const live = data?.groups.find((g) => g.id === id && g.state === "ready");
  const [held, setHeld] = useState(live);
  if (live && live !== held) setHeld(live);
  const group = live ?? held;
  if (group && notes)
    return <CheckForm key={`${group.id}:${group.run}`} group={group} notes={notes} />;
  return (
    <>
      <PageHeader title={copy.inbox.sortTitle} onBack={() => back()} />
      {data && notes ? (
        <EmptyState title={copy.found.gone} />
      ) : (
        <EmptyState kind="loading" what={copy.found.what} />
      )}
    </>
  );
}
