import { ArrowClockwiseIcon, ArrowSquareOutIcon } from "@/components/icons/phosphor/index.ts";
import type { OutsideLink } from "@shared/outside.ts";
import type { MenuItem } from "@/components/list/menu-groups.tsx";
import { openOutside, refreshOutside } from "@/lib/flows/add/outside-flow.ts";
import { linkState } from "@/lib/notes/outside.ts";
import { niceDate } from "@/lib/notes/model.ts";
import type { PullJob } from "@/lib/sync/pull-jobs.ts";
import { copy } from "@/content/index.ts";

export function linkSub(link: OutsideLink, job: PullJob | undefined): string {
  const tool = copy.outside.tool(link.tool);
  const state = linkState(job);
  if (state.kind === "read") return copy.outside.read(tool, niceDate(state.date));
  return state.kind === "noKey" ? copy.outside.noKey(tool) : tool;
}

export function outsideFrom(link: OutsideLink | undefined, job: PullJob | undefined) {
  if (!link) return undefined;
  const tool = copy.outside.tool(link.tool);
  return linkState(job).kind === "noKey" ? copy.outside.fromNoKey(tool) : copy.outside.from(tool);
}

export function outsideItems(
  link: OutsideLink,
  job: PullJob | undefined,
  close: () => void,
): MenuItem[] {
  const state = linkState(job);
  const open: MenuItem = {
    id: "outside-open",
    icon: ArrowSquareOutIcon,
    title: copy.outside.open(copy.outside.tool(link.tool)),
    onClick: () => {
      openOutside(link);
      close();
    },
  };
  if (state.kind !== "read" || !job) return [open];
  return [
    open,
    {
      id: "outside-refresh",
      icon: ArrowClockwiseIcon,
      title: copy.outside.refresh(niceDate(state.date)),
      onClick: () => {
        close();
        void refreshOutside(link, job);
      },
    },
  ];
}
