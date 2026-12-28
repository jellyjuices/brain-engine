import { useState } from "react";
import { Button } from "@/components/button/button.tsx";
import { confirmSheet } from "@/components/sheet/confirm-sheet.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { failureText } from "@/lib/sync/agent-api.ts";
import type { ApiResult } from "@/lib/sync/api.ts";

const words = copy.setup.agent;

export interface NewTokenButtonProps {
  disabled?: boolean;
  onMake: () => Promise<ApiResult<{ token: string }>>;
}

export function NewTokenButton({ disabled, onMake }: NewTokenButtonProps) {
  const [making, setMaking] = useState(false);

  async function make() {
    const answer = await confirmSheet(words.newTokenAsk, words.newTokenBody, [
      { id: "make", label: words.newToken },
      { id: "keep", label: copy.settings.notNow, variant: "outlined" },
    ]);
    if (answer !== "make") return;
    setMaking(true);
    const res = await onMake();
    setMaking(false);
    if (!res.ok) toast(failureText(res), { tone: "error" });
  }

  return (
    <Button
      type="button"
      variant="outlined"
      block
      busy={making}
      disabled={disabled}
      onClick={() => void make()}
    >
      {words.newToken}
    </Button>
  );
}
