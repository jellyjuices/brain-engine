import { Button } from "@/components/button/button.tsx";
import { copy } from "@/content/index.ts";
import { useBrainName } from "@/hooks/use-brain-name.ts";
import { setLinkStep } from "@/lib/lock/link-state.ts";
import { thisDevice } from "@/lib/platform/this-device.ts";
import { LinkPage } from "./link-page.tsx";
import { LinkState } from "./link-state.tsx";

export function LinkDonePage({ name }: { name: string }) {
  const brain = useBrainName();

  return (
    <LinkPage view="done" title={brain}>
      <LinkState
        drawing={{ pose: "joined", mood: "happy", laptop: thisDevice().type === "laptop" }}
        title={copy.pairing.doneTitle(name)}
        action={<Button onClick={() => setLinkStep(null)}>{copy.pairing.open(brain)}</Button>}
      />
    </LinkPage>
  );
}
