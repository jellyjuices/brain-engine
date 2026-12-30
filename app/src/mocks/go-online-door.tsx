import { useState } from "react";
import {
  ArrowsClockwiseIcon,
  CloudIcon,
  EnvelopeSimpleIcon,
  KeyIcon,
} from "@/components/icons/phosphor/index.ts";
import { Button } from "@/components/button/button.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { ONLINE_WORDS } from "./go-online-data.ts";
import { OnboardingPoints, type Point } from "./onboarding-points.tsx";
import { PairingCopyRow } from "./pairing-copy-row.tsx";
import { BRAIN } from "./pairing-data.ts";

const words = ONLINE_WORDS.door;

const COPY_NOW: Point = { icon: KeyIcon, title: words.tokenHint };
const REPLACED: Point = { icon: ArrowsClockwiseIcon, title: words.replaced };
const SIGN_IN: Point = { icon: EnvelopeSimpleIcon, title: words.domainHint };
const PRIVACY: Point = { icon: CloudIcon, title: words.private };

export interface GoOnlineDoorProps {
  freeHost: string;
  ownDomain: boolean;
  claudeHasToken: boolean;
}

export function GoOnlineDoor({ freeHost, ownDomain, claudeHasToken }: GoOnlineDoorProps) {
  const address = ownDomain ? BRAIN.doorAtDomain : `https://${freeHost}/mcp`;
  const [madeNew, setMadeNew] = useState(false);
  const kept = claudeHasToken && !madeNew;
  const points = [
    ...(kept ? [] : [COPY_NOW]),
    ...(madeNew ? [REPLACED] : []),
    ...(ownDomain ? [SIGN_IN] : []),
    PRIVACY,
  ];
  return (
    <>
      <List label={words.question}>
        <PairingCopyRow title={words.address} value={address} />
        {kept ? (
          <ListRow
            title={words.kept}
            sub={words.keptHint}
            end={
              <Button type="button" variant="outlined" size="sm" onClick={() => setMadeNew(true)}>
                {words.newToken}
              </Button>
            }
          />
        ) : (
          <PairingCopyRow title={words.token} value={BRAIN.token} />
        )}
      </List>
      <OnboardingPoints size="sm" label={words.notes} points={points} />
    </>
  );
}
