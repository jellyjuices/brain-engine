import { copy } from "@/content/index.ts";
import { LinkCheckingPage } from "./link-checking-page.tsx";
import { LinkCodeStep } from "./link-code-step.tsx";
import { LinkPage } from "./link-page.tsx";
import { LinkProblemPage } from "./link-problem-page.tsx";
import { LinkScan } from "./link-scan.tsx";
import { LinkStartPage } from "./link-start-page.tsx";
import { useLinkCode } from "./use-link-code.ts";
import { useLinkWay, type LinkWay } from "./use-link-way.ts";

export function LinkCodePage({ arrived }: { arrived?: string }) {
  const { code, state, typed, type, send, retry } = useLinkCode(arrived);
  const { way, setWay, scans, gone, starts } = useLinkWay(!!arrived);

  function go(next: LinkWay) {
    type("");
    setWay(next);
  }

  if (state !== "typing" && state !== "checking")
    return <LinkProblemPage problem={state} onRetry={retry} />;
  if (state === "checking" && !typed) return <LinkCheckingPage />;
  if (state === "typing" && way === "start")
    return <LinkStartPage gone={gone} scans={scans} onPick={go} />;
  if (state === "typing" && way === "scan")
    return <LinkScan onScan={send} onType={() => go("code")} onCancel={() => go("start")} />;
  return (
    <LinkPage
      view="code"
      title={copy.pairing.codeTitle}
      sub={scans ? undefined : copy.pairing.getCode}
      onBack={starts && state === "typing" ? () => go("start") : undefined}
    >
      <LinkCodeStep code={code} checking={state === "checking"} onType={type} />
    </LinkPage>
  );
}
