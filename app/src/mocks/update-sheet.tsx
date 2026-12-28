import { useState } from "react";
import { ListRow } from "@/components/list/list-row.tsx";
import { Sheet } from "@/components/sheet/sheet.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { copy } from "@/content/index.ts";
import { UpdateBody } from "./update-body.tsx";
import { UPDATE_STEPS } from "./update-data.ts";
import type { UpdateState } from "./use-update.ts";

export function UpdateSheet({ update, title }: { update: UpdateState; title: string }) {
  const [open, setOpen] = useState(false);
  const { run } = update;
  return (
    <>
      <ListRow
        title={title}
        sub={run.running ? `Step ${run.at + 1} of ${UPDATE_STEPS.length}` : undefined}
        busy={run.running}
        chevron={!run.running}
        onClick={() => setOpen(true)}
      />
      <Sheet
        open={open}
        onOpenChange={setOpen}
        title={title}
        header={<SheetHead title={title} />}
        closeLabel={copy.common.close}
      >
        <UpdateBody update={update} />
      </Sheet>
    </>
  );
}
