import { useId } from "react";
import { ExportIcon, PlusSquareIcon, XIcon } from "@phosphor-icons/react";
import { IconButton } from "@/components/icon-button/icon-button.tsx";
import { Icon } from "@/components/icon/icon.tsx";
import { copy } from "@/content/index.ts";
import { useBrainName } from "@/hooks/use-brain-name.ts";
import styles from "./home-tip.module.css";

const STEPS = [
  { icon: ExportIcon, words: copy.pairing.saveShare },
  { icon: PlusSquareIcon, words: copy.pairing.saveAdd },
];

export function HomeTipCard({ onClose }: { onClose: () => void }) {
  const title = useId();
  const brain = useBrainName();
  return (
    <aside className={styles.tip} aria-labelledby={title}>
      <h2 id={title} className={styles.title}>
        {copy.pairing.saveTitle(brain)}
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
