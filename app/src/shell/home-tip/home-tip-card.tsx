import { useId } from "react";
import clsx from "clsx";
import { ExportIcon, PlusSquareIcon, XIcon } from "@/components/icons/phosphor/index.ts";
import { IconButton } from "@/components/icon-button/icon-button.tsx";
import { Icon } from "@/components/icon/icon.tsx";
import { copy } from "@/content/index.ts";
import styles from "./home-tip.module.css";

const STEPS = [
  { icon: ExportIcon, words: copy.pairing.saveShare },
  { icon: PlusSquareIcon, words: copy.pairing.saveAdd },
];

export interface HomeTipCardProps {
  brain: string;
  onClose: () => void;
  className?: string;
}

export function HomeTipCard({ brain, onClose, className }: HomeTipCardProps) {
  const title = useId();
  return (
    <aside className={clsx(styles.tip, className)} aria-labelledby={title}>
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
