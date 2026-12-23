import { PlusIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import styles from "./goal.module.css";

export function GoalAddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <div className={styles.add}>
      <Button variant="ghost" size="sm" icon={PlusIcon} onClick={onClick}>
        {label}
      </Button>
    </div>
  );
}
