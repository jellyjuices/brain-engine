import { useState } from "react";
import { Markdown } from "@/components/markdown/markdown.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { NoteMissing } from "./note-missing.tsx";

export function RawTalk({ path, onBack }: { path: string; onBack?: () => void }) {
  const [talk, setTalk] = useState<Record<string, unknown> | null>(null);
  if (!talk) return <NoteMissing path={path} onFound={setTalk} onBack={onBack} />;
  return (
    <>
      <PageHeader onBack={onBack} />
      <Markdown src={String(talk.body)} path={path} />
    </>
  );
}
