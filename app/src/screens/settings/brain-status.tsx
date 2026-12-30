import { BrainIcon } from "@/components/icons/phosphor/index.ts";
import { KindIcon } from "@/components/kind-icon/kind-icon.tsx";
import { copy } from "@/content/index.ts";
import styles from "./settings.module.css";

export function BrainStatus({ away }: { away: boolean }) {
  return (
    <div className={styles.identity}>
      <KindIcon name="add" size="lg" variant="primary" icon={BrainIcon} />
      <div className={styles.identityText}>
        <p className={styles.name}>{copy.common.appName}</p>
        <p className={styles.status} data-away={away} role="status">
          {away ? copy.settings.serverAway : copy.settings.serverOnline}
        </p>
      </div>
    </div>
  );
}
