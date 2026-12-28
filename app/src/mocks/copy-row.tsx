import { CheckIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { Button } from "@/components/button/button.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { toast } from "@/components/toast/toast-store.ts";

export function CopyRow({ title, value }: { title: string; value: string }) {
  const [copied, setCopied] = useState(false);

  async function copyValue() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      toast("Not copied. Select the text and copy it.", { tone: "error" });
    }
  }

  return (
    <ListRow
      title={title}
      sub={value}
      end={
        <Button
          variant="outlined"
          size="sm"
          icon={copied ? CheckIcon : undefined}
          aria-label={`${copied ? "Copied" : "Copy"}: ${title}`}
          onClick={() => void copyValue()}
        >
          {copied ? "Copied" : "Copy"}
        </Button>
      }
    />
  );
}
