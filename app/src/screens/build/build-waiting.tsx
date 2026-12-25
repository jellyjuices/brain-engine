import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";

export function BuildWaiting({ title }: { title: string }) {
  return (
    <>
      <PageHeader title={title} fallback="/add" />
      <EmptyState kind="loading" />
    </>
  );
}
