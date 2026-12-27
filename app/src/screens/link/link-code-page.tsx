import { ArrowClockwiseIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { copy } from "@/content/index.ts";
import { thisDevice } from "@/lib/platform/this-device.ts";
import { LinkCodeStep } from "./link-code-step.tsx";
import { LinkPage } from "./link-page.tsx";
import { LinkState } from "./link-state.tsx";
import { useLinkCode } from "./use-link-code.ts";

export function LinkCodePage({ arrived }: { arrived?: string }) {
  const { code, state, typed, type, retry } = useLinkCode(arrived);
  const laptop = thisDevice().type === "laptop";
  const checking = state === "checking";

  if (state === "typing" || (checking && typed))
    return (
      <LinkPage view="code" title={copy.pairing.codeTitle} sub={copy.pairing.getCode}>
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
