import { CarePanel } from "@/components/care-panel/care-panel.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { copy } from "@/content/index.ts";

export function CareScreen() {
  return (
    <>
      <PageHeader title={copy.care.title} fallback="/" />
      <CarePanel />
    </>
  );
}
