import type { OutsideLink } from "@shared/outside.ts";
import { MenuGroups } from "@/components/list/menu-groups.tsx";
import { openSheet } from "@/components/sheet/open-sheet.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { usePullJobs } from "@/hooks/use-pull-jobs.ts";
import { linkSub, outsideItems } from "./outside-items.ts";

interface OutsideSheetProps {
  link: OutsideLink;
  close: () => void;
}

function OutsideSheet({ link, close }: OutsideSheetProps) {
  const job = usePullJobs(true).get(link.url);
  return (
    <>
      <SheetHead title={link.title} context={linkSub(link, job)} />
      <MenuGroups groups={[outsideItems(link, job, close)]} />
    </>
  );
}

export function outsideSheet(link: OutsideLink): Promise<null> {
  return openSheet<null>(link.title, (finish) => (
    <OutsideSheet link={link} close={() => finish(null)} />
  ));
}
