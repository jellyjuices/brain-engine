import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import { Icon } from "@/components/icon/icon.tsx";
import styles from "./pairing-facts.module.css";

export interface PairingFact {
  icon: PhosphorIcon;
  title: string;
  sub?: string;
}

export function PairingFacts({ label, facts }: { label: string; facts: PairingFact[] }) {
  return (
    <ul className={styles.facts} aria-label={label}>
      {facts.map(({ icon, title, sub }) => (
        <li key={title} className={styles.fact}>
          <span className={styles.mark}>
            <Icon icon={icon} />
          </span>
          <span>
            {title}
            {sub && <span className={styles.sub}>{sub}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}
