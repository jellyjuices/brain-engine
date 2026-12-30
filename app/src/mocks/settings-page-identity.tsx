import { BrainIcon, CircleIcon } from "@/components/icons/phosphor/index.ts";
import { KindIcon } from "@/components/kind-icon/kind-icon.tsx";
import type { SettingsSample } from "./settings-page-state.ts";
import styles from "./settings-page.module.css";

const GLYPHS = { lobes: BrainIcon, dot: CircleIcon };

export function BrainIdentity({
  sample,
  line,
  off,
}: {
  sample: SettingsSample;
  line: string;
  off?: boolean;
}) {
  const { mark } = sample.look;
  return (
    <div className={styles.identity}>
      <span className={styles.mark}>
        <KindIcon
          name="add"
          size="lg"
          variant="primary"
          icon={mark === "letter" ? undefined : GLYPHS[mark as keyof typeof GLYPHS]}
        />
        {mark === "letter" && (
          <span aria-hidden="true" className={styles.letter}>
            {sample.name.charAt(0)}
          </span>
        )}
      </span>
      <div className={styles.identityText}>
        <p className={styles.name}>{sample.name}</p>
        <p className={styles.line} data-away={off}>
          {line}
        </p>
      </div>
    </div>
  );
}
