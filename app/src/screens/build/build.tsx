import { useEffect } from "react";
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

  return kind && <SubjectBuild key={kind} kind={kind} />;
}
