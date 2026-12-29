import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { copy } from "@/content/index.ts";

export function NoteLoading({ onBack }: { onBack?: () => void }) {
  return (
    <>
      <PageHeader title={copy.nav.note} onBack={onBack} />
      <EmptyState kind="loading" what={copy.states.thisNote} />
    </>
  );
}
