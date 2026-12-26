import { useId } from "react";
import { ExportIcon, PlusSquareIcon, XIcon } from "@phosphor-icons/react";
import { Icon } from "@/components/icon/icon.tsx";
import { IconButton } from "@/components/icon-button/icon-button.tsx";
import { copy } from "@/content/index.ts";
import { LINK_WORDS } from "./pairing-words.ts";
import styles from "./pairing-save-tip.module.css";

const STEPS = [
  { icon: ExportIcon, words: LINK_WORDS.saveShare },
  { icon: PlusSquareIcon, words: LINK_WORDS.saveAdd },
];

export function PairingSaveTip({ onClose }: { onClose: () => void }) {
  const title = useId();
  return (
    <aside className={styles.tip} aria-labelledby={title}>
      <h2 id={title} className={styles.title}>
        {LINK_WORDS.saveTitle}
      </h2>
      <IconButton icon={XIcon} label={copy.common.close} onClick={onClose} />
      <ol className={styles.steps}>
        {STEPS.map(({ icon, words }) => (
          <li key={words} className={styles.step}>
            <Icon icon={icon} />
            {words}
          </li>
        ))}
      </ol>
    </aside>
  );
}
