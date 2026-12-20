import { SparkleIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { useHelperState } from "@/hooks/use-helper-state.ts";
import { go } from "@/lib/platform/router.ts";
import { copy } from "@/content/index.ts";

export function AskButton() {
  const helper = useHelperState();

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
