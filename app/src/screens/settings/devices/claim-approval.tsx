import { Button } from "@/components/button/button.tsx";
import { PairSymbols } from "@/components/pair-symbols/pair-symbols.tsx";
import { copy } from "@/content/index.ts";
import type { ClaimAnswer } from "@/lib/flows/link/claims-flow.ts";
import type { DeviceClaim } from "@/lib/sync/claims-api.ts";
import { DeviceHero } from "./device-hero.tsx";
import styles from "./devices.module.css";

export interface ClaimApprovalProps {
  claim: DeviceClaim;
  busy?: ClaimAnswer;
  onAnswer: (answer: ClaimAnswer) => void;
}

export function ClaimApproval({ claim, busy, onAnswer }: ClaimApprovalProps) {
  const words = copy.devices;
  const { name, type, symbols } = claim;
  return (
    <div className={styles.subpage}>
      <div role="status">
        <DeviceHero
          type={type}
          title={words.approveTitle(name)}
          line={words.typeLine(words.types[type])}
        />
      </div>
      <PairSymbols symbols={symbols} />
      <p className={styles.match}>{words.matchFirst(name)}</p>
      <div className={styles.next}>
        <Button
          block
          variant="outlined"
          disabled={!!busy}
          busy={busy === "refuse"}
          busyLabel={words.refusing}
          onClick={() => onAnswer("refuse")}
        >
          {words.refuse}
        </Button>
        <Button
          block
          disabled={!!busy}
          busy={busy === "approve"}
          busyLabel={words.approving}
          onClick={() => onAnswer("approve")}
        >
          {words.approve}
        </Button>
      </div>
    </div>
  );
}
