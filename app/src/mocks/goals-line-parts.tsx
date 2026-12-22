import { UserIcon } from "@phosphor-icons/react";
import { Checkbox } from "@/components/checkbox/checkbox.tsx";
import { Icon } from "@/components/icon/icon.tsx";
import type { GoalPerson } from "./goals-types.ts";
import styles from "./goals-line.module.css";

export function PersonNote({ person }: { person: GoalPerson }) {
  return (
    <span className={styles.person}>
      <Icon icon={UserIcon} />
      {person.name} · {person.note}
    </span>
  );
}

export function LineItemRow({ text, onFinish }: { text: string; onFinish: () => void }) {
  return (
    <li className={styles.item}>
      <Checkbox checked={false} label={text} onCheckedChange={onFinish} />
      <span className={styles.itemText}>{text}</span>
    </li>
  );
}
