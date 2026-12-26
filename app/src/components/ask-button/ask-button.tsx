import { SparkleIcon, WifiSlashIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { Icon } from "@/components/icon/icon.tsx";
import { useHelperState } from "@/hooks/use-helper-state.ts";
import { go } from "@/lib/platform/router.ts";
import { copy } from "@/content/index.ts";
import styles from "./ask-button.module.css";

export function AskButton({ offlineLabel }: { offlineLabel?: string }) {
  const helper = useHelperState();

  if (offlineLabel)
    return (
      <p role="status" className={styles.offline}>
        <Icon icon={WifiSlashIcon} />
        {offlineLabel}
      </p>
    );

  return (
    <Button
      variant="outlined"
      size="sm"
      icon={SparkleIcon}
      disabled={helper !== "on"}
      onClick={() => go("/ask")}
    >
      {copy.ask.title}
    </Button>
  );
}
