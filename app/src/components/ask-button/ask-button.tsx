import { SparkleIcon } from "@phosphor-icons/react";
import type { HelperState } from "@shared/groups/index.ts";
import { Button } from "@/components/button/button.tsx";
import { copy } from "@/content/index.ts";
import { navigate } from "@/lib/platform/router.ts";

export function AskButton({ helper }: { helper: HelperState | null }) {
  return (
    <Button
      variant="outlined"
      size="sm"
      icon={SparkleIcon}
      disabled={helper !== "on"}
      onClick={() => navigate("ask")}
    >
      {copy.ask.title}
    </Button>
  );
}
