import { PlusIcon } from "@/components/icons/phosphor/index.ts";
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
