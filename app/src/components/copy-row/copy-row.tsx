import { useState } from "react";
import { CheckIcon, CopyIcon } from "@/components/icons/phosphor/index.ts";
import { Button } from "@/components/button/button.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import styles from "./copy-row.module.css";

export function CopyRow({ title, value }: { title: string; value: string }) {
  const [copied, setCopied] = useState<string>();
  const isCopied = copied === value;

  async function copyValue() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(value);
    } catch {
      toast(copy.common.copyFailed, { tone: "error" });
    }
  }

  return (
    <ListRow
      title={
        <>
          {title}
          <span className={styles.value}>{value}</span>
        </>
      }
      end={
        <Button
          type="button"
          variant="outlined"
          size="sm"
          icon={isCopied ? CheckIcon : CopyIcon}
          aria-label={isCopied ? undefined : copy.common.copyItem(title)}
          onClick={() => void copyValue()}
        >
          {isCopied ? copy.common.copied : copy.common.copy}
        </Button>
      }
    />
  );
}
