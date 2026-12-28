import { HomeTipCard } from "@/shell/home-tip/home-tip-card.tsx";
import { LINK_WORDS } from "./pairing-words.ts";
import styles from "./pairing-save-tip.module.css";

export function PairingSaveTip({ onClose }: { onClose: () => void }) {
  return <HomeTipCard brain={LINK_WORDS.brain} onClose={onClose} className={styles.tip} />;
}
