import { useEffect, useState } from "react";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { copy } from "@/content/index.ts";
import { useLoaded } from "@/hooks/use-loaded.ts";
import { loadSetup, type SetupStart } from "@/lib/flows/setup/setup-intake-flow.ts";
import { go, HOME } from "@/lib/platform/router.ts";
import { onHomeServer } from "@/lib/platform/this-device.ts";
import { SetupLoadState } from "./setup-load-state.tsx";
import { SetupParts } from "./setup-parts.tsx";

function FirstSetupHere() {
  const { loaded, retry } = useLoaded(loadSetup, "setup");
  const [first, setFirst] = useState<SetupStart>();
  if (!first && loaded.kind === "ready") setFirst(loaded.data);
  if (first) return <SetupParts first={first} />;
  const kind = loaded.kind === "ready" ? "loading" : loaded.kind;
  return (
    <>
      <PageHeader title={copy.setup.title} fallback={HOME} />
      <SetupLoadState kind={kind} what={copy.setup.theSetup} onRetry={retry} />
    </>
  );
}

function ToTodos() {
  useEffect(() => go(HOME, true), []);
  return null;
}

export function FirstSetup() {
  return onHomeServer() ? <FirstSetupHere /> : <ToTodos />;
}
