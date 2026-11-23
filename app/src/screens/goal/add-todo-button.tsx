import { PlusIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { goalTodosHref } from "@/lib/notes/goals.ts";
import { go } from "@/lib/platform/router.ts";
import styles from "./goal.module.css";
import { copy } from "@/content/index.ts";

export function AddTodoButton({ path }: { path: string }) {
  return (
    <div className={styles.add}>
      <Button variant="outlined" icon={PlusIcon} block onClick={() => go(goalTodosHref(path))}>
        {copy.goals.addTodo}
      </Button>
    </div>
  );
}
