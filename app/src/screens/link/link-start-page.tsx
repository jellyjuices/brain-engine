import { copy } from "@/content/index.ts";
import { thisDevice } from "@/lib/platform/this-device.ts";
import { LinkPage } from "./link-page.tsx";
import { LinkState } from "./link-state.tsx";
import { LinkWays, type LinkWaysProps } from "./link-ways.tsx";

export function LinkStartPage({ gone, ...ways }: LinkWaysProps & { gone: boolean }) {
  return (
    <LinkPage view="start" title={copy.pairing.link}>
      <LinkState
        {...(gone ? copy.pairing.gone : copy.pairing.start)}
        drawing={{
          pose: "apart",
          mood: gone ? "sad" : "hope",
          laptop: thisDevice().type === "laptop",
        }}
        action={<LinkWays {...ways} />}
      />
    </LinkPage>
  );
}
