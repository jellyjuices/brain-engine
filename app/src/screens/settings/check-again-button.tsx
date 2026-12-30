import { ArrowClockwiseIcon } from "@/components/icons/phosphor/index.ts";
import { useState } from "react";
import { Button } from "@/components/button/button.tsx";
import { copy } from "@/content/index.ts";

export function CheckAgainButton({ onCheck }: { onCheck: () => Promise<void> }) {
  const [checking, setChecking] = useState(false);

  async function check() {
    setChecking(true);
    await onCheck();
    setChecking(false);
  }

  return (
    <Button block icon={ArrowClockwiseIcon} busy={checking} onClick={() => void check()}>
      {copy.common.tryAgain}
    </Button>
  );
}
