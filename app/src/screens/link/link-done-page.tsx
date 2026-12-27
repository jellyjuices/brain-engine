import { useEffect, useState } from "react";
import { Button } from "@/components/button/button.tsx";
import { copy } from "@/content/index.ts";
import { setLinkStep } from "@/lib/lock/link-state.ts";
import { thisDevice } from "@/lib/platform/this-device.ts";
import { api } from "@/lib/sync/api.ts";
import { LinkPage } from "./link-page.tsx";
import { LinkState } from "./link-state.tsx";

interface LookAnswer {
  look?: { brand?: { name?: string } } | null;
}

export function LinkDonePage({ name }: { name: string }) {
  const [brain, setBrain] = useState<string>(copy.common.appName);

  useEffect(() => {
    void api<LookAnswer>("/api/look", { quiet401: true }).then((res) => {
      const known = res.ok && res.data.look?.brand?.name;
      if (known) setBrain(known);
    });
  }, []);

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
