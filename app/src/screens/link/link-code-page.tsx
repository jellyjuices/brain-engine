import { useState } from "react";
import { ArrowClockwiseIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { copy } from "@/content/index.ts";
import { isDeletedDevice } from "@/lib/lock/device-link.ts";
import { canScan } from "@/lib/platform/qr-camera.ts";
import { thisDevice } from "@/lib/platform/this-device.ts";
import { LinkCodeStep } from "./link-code-step.tsx";
import { LinkPage } from "./link-page.tsx";
import { LinkScan } from "./link-scan.tsx";
import { LinkState } from "./link-state.tsx";
import { LinkWays } from "./link-ways.tsx";
import { useLinkCode } from "./use-link-code.ts";

type Way = "start" | "scan" | "code";

export function LinkCodePage({ arrived }: { arrived?: string }) {
  const { code, state, typed, type, send, retry } = useLinkCode(arrived);
  const [scans] = useState(canScan);
  const [gone] = useState(isDeletedDevice);
  const starts = scans || gone;
  const [way, setWay] = useState<Way>(arrived || !starts ? "code" : "start");
  const laptop = thisDevice().type === "laptop";
  const checking = state === "checking";

  function go(next: Way) {
    type("");
    setWay(next);
  }

  if (state === "typing" && way === "start")
    return (
      <LinkPage view="start" title={copy.pairing.link}>
        <LinkState
          {...(gone ? copy.pairing.gone : copy.pairing.start)}
          drawing={{ pose: "apart", mood: gone ? "sad" : "hope", laptop }}
          action={<LinkWays scans={scans} onPick={go} />}
        />
      </LinkPage>
    );
  if (state === "typing" && way === "scan")
    return <LinkScan onScan={send} onType={() => go("code")} onCancel={() => go("start")} />;
  if (state === "typing" || (checking && typed))
    return (
      <LinkPage
        view="code"
        title={copy.pairing.codeTitle}
        sub={scans ? undefined : copy.pairing.getCode}
        onBack={starts && !checking ? () => go("start") : undefined}
      >
        <LinkCodeStep code={code} checking={checking} onType={type} />
      </LinkPage>
    );
  if (checking)
    return (
      <LinkPage view="checking" title={copy.pairing.link}>
        <LinkState
          drawing={{ pose: "close", mood: "hope", laptop }}
          title={copy.pairing.checking}
        />
      </LinkPage>
    );
  return (
    <LinkPage view="problem" title={copy.pairing.link}>
      <LinkState
        {...copy.pairing.problems[state]}
        drawing={{ pose: "apart", mood: "sad", laptop }}
        failed
        offline={state === "offline"}
        action={
          <Button icon={ArrowClockwiseIcon} onClick={retry}>
            {copy.common.tryAgain}
          </Button>
        }
      />
    </LinkPage>
  );
}
