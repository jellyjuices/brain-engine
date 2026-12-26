import { useState } from "react";
import { Markdown } from "@/components/markdown/markdown.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { back } from "@/lib/platform/router.ts";
import { NoteMissing } from "./note-missing.tsx";

export function RawTalk({ path }: { path: string }) {
  const [talk, setTalk] = useState<Record<string, unknown> | null>(null);
  if (!talk) return <NoteMissing path={path} onFound={setTalk} />;
  return (
    <>
      <PageHeader onBack={() => back()} />
      <Markdown src={String(talk.body)} path={path} />
    </>
  );
}
