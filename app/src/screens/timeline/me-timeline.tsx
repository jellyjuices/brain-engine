import { PageHeader } from "@/components/page-header/page-header.tsx";
import { copy } from "@/content/index.ts";
import { MeAnswers } from "./me-answers.tsx";

export function MeTimeline() {
  return (
    <>
      <PageHeader
        kicker={copy.notes.folders.me}
        title={copy.ask.timeline}
        sub={copy.ask.answersAbout}
        fallback="/brain/me"
      />
      <MeAnswers />
    </>
  );
}
