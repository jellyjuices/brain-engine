import { useEffect } from "react";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { copy } from "@/content/index.ts";
import { useRoute } from "@/hooks/use-route.ts";
import { isBuildKind } from "@/lib/notes/build-kinds.ts";
import { go } from "@/lib/platform/router.ts";
import { SubjectBuild } from "./subject-build.tsx";

export function BuildScreen() {
  const { rest } = useRoute();
  const kind = isBuildKind(rest) ? rest : null;

  useEffect(() => {
    if (!kind) go("/add", true);
  }, [kind]);

  if (!kind) return <PageHeader title={copy.add.newTitle} fallback="/add" />;
  return <SubjectBuild key={kind} kind={kind} />;
}
