import { ArrowClockwiseIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { copy } from "@/content/index.ts";
import type { UpdateState } from "./use-update.ts";

function versionSub({ version, found, check, started }: UpdateState): string {
  if (check === "failed") return `${version}. The check did not work. Try again later.`;
  if (found || started) return version;
  return `${version}, the latest. Checked today.`;
}

export function UpdateVersionRow({ update, canCheck }: { update: UpdateState; canCheck: boolean }) {
  const checking = update.check === "checking";
  return (
    <ListRow
      title={copy.settings.version}
      sub={canCheck ? versionSub(update) : update.version}
      end={
        canCheck &&
        !update.started && (
          <Button
            variant="outlined"
            size="sm"
            icon={ArrowClockwiseIcon}
            busy={checking}
            onClick={update.checkNow}
          >
            {checking ? "Checking" : "Check now"}
          </Button>
        )
      }
    />
  );
}
