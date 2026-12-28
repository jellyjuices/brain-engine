import { copy } from "@/content/index.ts";
import { thisDevice } from "@/lib/platform/this-device.ts";
import { LinkPage } from "./link-page.tsx";
import { LinkState } from "./link-state.tsx";

export function LinkCheckingPage() {
  return (
    <LinkPage view="checking" title={copy.pairing.link}>
      <LinkState
        drawing={{ pose: "close", mood: "hope", laptop: thisDevice().type === "laptop" }}
        title={copy.pairing.checking}
      />
    </LinkPage>
  );
}
